export type CellValue = string | number | boolean | null;

export type Sheet = {
  cells: CellValue[][];
};

export type Workbook = {
  sheets: Sheet[];
};