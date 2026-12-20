import { createCell, sameCellValue, type Cell, type CellAlignment, type CellPosition, type CellValue } from "./cell.ts";
import { normalizeFormula } from "./formulas/normalize.ts";
import { recalculateWorkbook } from "./formulas/recalculate.ts";
import { redirectMovedReferences } from "./formulas/redirect.ts";
import { cellBounds } from "./ranges.ts";

export * from "./cell.ts";

export type Sheet = {
  cells: Cell[][];
};

export type Workbook = {
  editable: boolean;
  sheets: Sheet[];
};

function normalizeCell(cell: Cell): Cell {
  if (cell.formula === null) return cell;
  const formula = normalizeFormula(cell.formula);
  return formula === cell.formula ? cell : { ...cell, formula };
}

function rewriteSheetFormulas(sheet: Sheet, rewrite: (formula: string) => string): Sheet {
  let cells = sheet.cells;
  sheet.cells.forEach((row, r) => row.forEach((cell, c) => {
    if (cell.formula === null) return;
    const formula = rewrite(cell.formula);
    if (formula === cell.formula) return;
    if (cells === sheet.cells) cells = cells.slice();
    if (cells[r] === row) cells[r] = row.slice();
    cells[r][c] = { ...cell, formula };
  }));
  return cells === sheet.cells ? sheet : { ...sheet, cells };
}

// Prepare loaded workbooks before they reach the editor, preview or answer checker.
export function initializeWorkbook(workbook: Workbook): Workbook {
  const sheets = workbook.sheets.map(sheet => rewriteSheetFormulas(sheet, normalizeFormula));
  return recalculateWorkbook(sheets.every((sheet, i) => sheet === workbook.sheets[i])
    ? workbook : { ...workbook, sheets });
}

export function createSheet(rowCount: number, columnCount: number): Sheet {
  return {
    cells: Array.from({ length: rowCount }, () =>
      Array.from({ length: columnCount }, () => createCell(null)),
    ),
  };
}

export function updateCell(
  workbook: Workbook,
  sheetIndex: number,
  rowIndex: number,
  columnIndex: number,
  value: CellValue,
  alignment?: CellAlignment,
): Workbook {
  const current = workbook.sheets[sheetIndex]?.cells[rowIndex]?.[columnIndex];
  const cell = createCell(value, alignment ?? current?.alignment);
  if (typeof value === "string" && value.startsWith("=")) {
    cell.formula = value;
    cell.value = null;
  }
  return pasteCells(workbook, sheetIndex, rowIndex, columnIndex, [[cell]]);
}

export function canPasteCells(sheet: Sheet, rowIndex: number, columnIndex: number, block: Cell[][]): boolean {
  const width = block[0]?.length ?? 0;
  return (
    width > 0 &&
    Number.isInteger(rowIndex) && rowIndex >= 0 &&
    Number.isInteger(columnIndex) && columnIndex >= 0 &&
    block.every((row, offset) =>
      row.length === width && (sheet.cells[rowIndex + offset]?.length ?? 0) >= columnIndex + width,
    )
  );
}

export function pasteCells(
  workbook: Workbook,
  sheetIndex: number,
  rowIndex: number,
  columnIndex: number,
  block: Cell[][],
  cutSource?: CellPosition,
): Workbook {
  const sheet = workbook.sheets[sheetIndex];
  if (workbook.editable === false) return workbook;
  if (!sheet || !canPasteCells(sheet, rowIndex, columnIndex, block)) return workbook;

  const source = cutSource && block.every((row, rowOffset) => row.every((cell, columnOffset) => {
    const current = sheet.cells[cutSource.rowIndex + rowOffset]?.[cutSource.columnIndex + columnOffset];
    return current && sameCellValue(current.value, cell.value) &&
      current.formula === cell.formula && current.alignment === cell.alignment;
  })) ? cutSource : undefined;

  if (source && source.rowIndex === rowIndex && source.columnIndex === columnIndex) return workbook;

  const cells = sheet.cells.map((row, currentRow) => {
    const pastedRow = block[currentRow - rowIndex];
    const sourceRow = source ? block[currentRow - source.rowIndex] : undefined;
    if (!pastedRow && !sourceRow) return row;

    return row.map((cell, currentColumn) => {
      const pastedCell = pastedRow?.[currentColumn - columnIndex];
      if (pastedCell) return { ...normalizeCell(pastedCell) };
      if (source && sourceRow?.[currentColumn - source.columnIndex]) return createCell(null);
      return cell;
    });
  });

  const sheets = workbook.sheets.slice();
  sheets[sheetIndex] = { ...sheet, cells };
  if (source) {
    const bounds = cellBounds(source, {
      rowIndex: source.rowIndex + block.length - 1,
      columnIndex: source.columnIndex + block[0].length - 1,
    });
    const destination = { rowIndex, columnIndex };
    // Rewrite the completed move once, including formulas inside the pasted block.
    sheets[sheetIndex] = rewriteSheetFormulas(sheets[sheetIndex], formula =>
      redirectMovedReferences(formula, bounds, destination));
  }
  return recalculateWorkbook({ ...workbook, sheets });
}
