export type CellValue = string | number | boolean | null;

export type Sheet = {
  cells: CellValue[][];
};

export type Workbook = {
  sheets: Sheet[];
};

export function createSheet(rowCount: number, columnCount: number): Sheet {
  return {
    cells: Array.from({ length: rowCount }, () =>
      Array<CellValue>(columnCount).fill(null),
    ),
  };
}
