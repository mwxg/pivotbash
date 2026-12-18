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

export function updateCell(
  workbook: Workbook,
  sheetIndex: number,
  rowIndex: number,
  columnIndex: number,
  value: CellValue,
): Workbook {
  return {
    sheets: workbook.sheets.map((sheet, currentSheet) =>
      currentSheet === sheetIndex
        ? {
            ...sheet,
            cells: sheet.cells.map((row, currentRow) =>
              currentRow === rowIndex
                ? row.map((cell, currentColumn) =>
                    currentColumn === columnIndex ? value : cell,
                  )
                : row,
            ),
          }
        : sheet,
    ),
  };
}