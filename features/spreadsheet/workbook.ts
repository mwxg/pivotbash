export type CellValue = string | number;

export type Column = {
    id: string;
    label: string;
};

export type Row = {
    id: string;
    cells: Record<string, CellValue>;
};

export type Workbook = {
  columns: Column[];
  rows: Row[];
};