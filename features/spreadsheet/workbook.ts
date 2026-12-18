export type CellValue = string | number | boolean | null;

export type CellAlignment = "left" | "center" | "right";

export type Cell = {
  value: CellValue;
  alignment: CellAlignment;
};

export type Sheet = {
  cells: Cell[][];
};

export type Workbook = {
  sheets: Sheet[];
};

export function parseCellInput(input: string): CellValue {
  if (input === "") return null;

  const trimmed = input.trim();
  if (/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(trimmed)) {
    const number = Number(trimmed);
    if (Number.isFinite(number)) return number;
  }

  return input;
}

export function createSheet(rowCount: number, columnCount: number): Sheet {
  return {
    cells: Array.from({ length: rowCount }, () =>
      Array.from({ length: columnCount }, (): Cell => ({ value: null, alignment: "left" })),
    ),
  };
}

export function updateCell(
  workbook: Workbook,
  sheetIndex: number,
  rowIndex: number,
  columnIndex: number,
  value: CellValue,
  alignment: CellAlignment = typeof value === "number" ? "right" : "left",
): Workbook {
  return {
    sheets: workbook.sheets.map((sheet, currentSheet) =>
      currentSheet === sheetIndex
        ? {
            ...sheet,
            cells: sheet.cells.map((row, currentRow) =>
              currentRow === rowIndex
                ? row.map((cell, currentColumn) =>
                    currentColumn === columnIndex ? { value, alignment } : cell,
                  )
                : row,
            ),
          }
        : sheet,
    ),
  };
}
