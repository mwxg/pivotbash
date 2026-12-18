import type { Sheet, Workbook } from "./workbook";

function haveSameSheetValues(actual: Sheet, expected: Sheet): boolean {
  if (actual.cells.length !== expected.cells.length) return false;

  return actual.cells.every((row, rowIndex) => {
    const expectedRow = expected.cells[rowIndex];
    if (row.length !== expectedRow.length) return false;

    return row.every((cell, columnIndex) => cell.value === expectedRow[columnIndex].value);
  });
}

export function haveSameWorkbookValues(actual: Workbook, expected: Workbook): boolean {
  if (actual.sheets.length !== expected.sheets.length) return false;

  return actual.sheets.every((sheet, index) => haveSameSheetValues(sheet, expected.sheets[index]));
}
