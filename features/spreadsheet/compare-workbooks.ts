import type { CellBounds } from "./ranges";
import { sameCellValue, type Cell, type Sheet, type Workbook } from "./workbook.ts";

function matchesCell(actual: Cell, expected: Cell): boolean {
  // Pending formulas must not satisfy a challenge that expects a blank.
  return sameCellValue(actual.value, expected.value) &&
    (actual.value !== null || actual.formula === expected.formula);
}

export function haveSameRangeValues(actual: Sheet, expected: Sheet, bounds: CellBounds): boolean {
  for (let row = bounds.firstRow; row <= bounds.lastRow; row++) {
    for (let column = bounds.firstColumn; column <= bounds.lastColumn; column++) {
      const cell = actual.cells[row]?.[column];
      const target = expected.cells[row]?.[column];
      if (!cell || !target || !matchesCell(cell, target)) return false;
    }
  }
  return true;
}

function haveSameSheetValues(actual: Sheet, expected: Sheet): boolean {
  if (actual.cells.length !== expected.cells.length) return false;

  return actual.cells.every((row, rowIndex) => {
    const expectedRow = expected.cells[rowIndex];
    if (row.length !== expectedRow.length) return false;

    return row.every((cell, columnIndex) => matchesCell(cell, expectedRow[columnIndex]));
  });
}

export function haveSameWorkbookValues(actual: Workbook, expected: Workbook): boolean {
  if (actual.sheets.length !== expected.sheets.length) return false;

  return actual.sheets.every((sheet, index) => haveSameSheetValues(sheet, expected.sheets[index]));
}
