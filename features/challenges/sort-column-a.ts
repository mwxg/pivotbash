import type { Workbook } from "../spreadsheet/workbook";

export const prompt = "Sort the numbers in column A in ascending order.";

export function createStartingWorkbook(): Workbook {
  return { cells: [[42], [7], [19], [3]] };
}

export function isComplete(workbook: Workbook): boolean {
  const expected = [3, 7, 19, 42];

  return (
    workbook.cells.length === expected.length &&
    expected.every((value, index) => {
      const row = workbook.cells[index];
      return row?.length === 1 && row[0] === value;
    })
  );
}