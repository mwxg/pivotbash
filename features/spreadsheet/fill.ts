import { translateCopiedCells } from "./formulas/translate.ts";
import type { CellBounds } from "./ranges";
import { pasteCells, type Cell, type Workbook } from "./workbook.ts";

export type FillDirection = "down" | "right";

export function fillCells(
  workbook: Workbook,
  sheetIndex: number,
  bounds: CellBounds,
  direction: FillDirection,
): Workbook {
  const sheet = workbook.sheets[sheetIndex];
  if (!workbook.editable || !sheet) return workbook;

  const { firstRow, lastRow, firstColumn, lastColumn } = bounds;
  if (![firstRow, lastRow, firstColumn, lastColumn].every(Number.isSafeInteger) ||
      firstRow < 0 || firstColumn < 0 || firstRow > lastRow || firstColumn > lastColumn ||
      lastRow >= sheet.cells.length) return workbook;

  // A selection one cell deep takes its source from just outside the selection.
  const down = direction === "down";
  const sourceRow = down && firstRow === lastRow ? firstRow - 1 : firstRow;
  const sourceColumn = !down && firstColumn === lastColumn ? firstColumn - 1 : firstColumn;
  if (sourceRow < 0 || sourceColumn < 0) return workbook;
  for (let row = sourceRow; row <= lastRow; row++) {
    if (!sheet.cells[row]?.[lastColumn]) return workbook;
  }

  const source = { rowIndex: sourceRow, columnIndex: sourceColumn };
  const limits = { rowCount: sheet.cells.length, columnCount: sheet.cells[0].length };
  const targetRow = down ? sourceRow + 1 : firstRow;
  const targetColumn = down ? firstColumn : sourceColumn + 1;
  const block: Cell[][] = Array.from({ length: lastRow - targetRow + 1 }, () => []);
  if (down) {
    const top = [sheet.cells[sourceRow].slice(firstColumn, lastColumn + 1)];
    for (let rowIndex = targetRow; rowIndex <= lastRow; rowIndex++) {
      const destination = { rowIndex, columnIndex: firstColumn };
      block[rowIndex - targetRow] = translateCopiedCells(top, source, destination, limits)[0];
    }
  } else {
    const left = sheet.cells.slice(firstRow, lastRow + 1).map(row => [row[sourceColumn]]);
    for (let columnIndex = targetColumn; columnIndex <= lastColumn; columnIndex++) {
      const destination = { rowIndex: firstRow, columnIndex };
      const column = translateCopiedCells(left, source, destination, limits);
      column.forEach(([cell], index) => block[index].push(cell));
    }
  }

  // Apply the complete rectangle before recalculating any dependent formulas.
  return pasteCells(workbook, sheetIndex, targetRow, targetColumn, block);
}
