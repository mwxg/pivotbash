import type { FormulaError } from "./formulas/errors";

export type CellValue = string | number | boolean | FormulaError | null;

export type CellAlignment = "left" | "center" | "right";

export type CellPosition = { rowIndex: number; columnIndex: number };

export type Cell = {
  value: CellValue;
  formula: string | null;
  alignment: CellAlignment;
};

export type Sheet = {
  cells: Cell[][];
};

export type Workbook = {
  editable: boolean;
  sheets: Sheet[];
};

export function columnLabel(columnIndex: number): string {
  let label = "";
  for (let n = columnIndex + 1; n > 0; n = Math.floor((n - 1) / 26)) {
    label = String.fromCharCode(65 + (n - 1) % 26) + label;
  }
  return label;
}

export function cellAddress(rowIndex: number, columnIndex: number): string {
  return `${columnLabel(columnIndex)}${rowIndex + 1}`;
}

export function createCell(
  value: CellValue,
  alignment: CellAlignment = typeof value === "number" ? "right" : "left",
): Cell {
  return { value, alignment, formula: null };
}

export function cellFromInput(input: string): Cell {
  if (input.startsWith("=")) return { ...createCell(null), formula: input };
  return createCell(parseCellInput(input));
}

export function displayCellValue({ value, formula }: Cell): string {
  // Show the source while a formula has no calculated result.
  if (value === null) return formula ?? "";
  return typeof value === "object" ? value.code : String(value);
}

export function sameCellValue(a: CellValue, b: CellValue): boolean {
  return a === b || (a !== null && b !== null && typeof a === "object" &&
    typeof b === "object" && a.code === b.code);
}

export function parseCellInput(input: string): CellValue {
  if (input === "") return null;

  const trimmed = input.trim();
  if (/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(trimmed)) {
    const number = Number(trimmed);
    if (Number.isFinite(number)) return number;
  }

  return input;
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
  return pasteCells(workbook, sheetIndex, rowIndex, columnIndex, [[createCell(value, alignment)]]);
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

  return {
    ...workbook,
    sheets: workbook.sheets.map((current, currentSheet) =>
      currentSheet === sheetIndex
        ? {
            ...current,
            cells: current.cells.map((row, currentRow) => {
              const pastedRow = block[currentRow - rowIndex];
              const sourceRow = source ? block[currentRow - source.rowIndex] : undefined;
              if (!pastedRow && !sourceRow) return row;

              return row.map((cell, currentColumn) => {
                const pastedCell = pastedRow?.[currentColumn - columnIndex];
                if (pastedCell) return { ...pastedCell };
                if (source && sourceRow?.[currentColumn - source.columnIndex]) return createCell(null);
                return cell;
              });
            }),
          }
        : current,
    ),
  };
}
