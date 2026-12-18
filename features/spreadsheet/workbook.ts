export type CellValue = string | number | boolean | null;

export type Workbook = {
  cells: CellValue[][];
};

export function sortNumericColumnAscending(
  workbook: Workbook,
  columnIndex: number,
): Workbook {
  const rows = workbook.cells.map((row) => {
    const value = row[columnIndex];

    if (typeof value !== "number" || !Number.isFinite(value)) {
      throw new TypeError("Every row must have a finite number in the sort column.");
    }

    return { row, value };
  });

  rows.sort((first, second) => first.value - second.value);

  return { cells: rows.map(({ row }) => row) };
}
