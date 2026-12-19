import { sameCellValue, type Sheet, type Workbook } from "./workbook.ts";

function haveSameSheetValues(actual: Sheet, expected: Sheet): boolean {
  if (actual.cells.length !== expected.cells.length) return false;

  return actual.cells.every((row, rowIndex) => {
    const expectedRow = expected.cells[rowIndex];
    if (row.length !== expectedRow.length) return false;

    return row.every((cell, columnIndex) => {
      const expectedCell = expectedRow[columnIndex];
      // Pending formulas must not satisfy a challenge that expects a blank.
      return sameCellValue(cell.value, expectedCell.value) &&
        (cell.value !== null || cell.formula === expectedCell.formula);
    });
  });
}

export function haveSameWorkbookValues(actual: Workbook, expected: Workbook): boolean {
  if (actual.sheets.length !== expected.sheets.length) return false;

  return actual.sheets.every((sheet, index) => haveSameSheetValues(sheet, expected.sheets[index]));
}
