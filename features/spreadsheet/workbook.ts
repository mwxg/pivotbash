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

export function createCell(
  value: CellValue,
  alignment: CellAlignment = typeof value === "number" ? "right" : "left",
): Cell {
  return { value, alignment };
}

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
      Array.from({ length: columnCount }, () => createCell(null)),
    ),
  };
}

export function updateCell(
  workbook: Workbook,
  sheetIndex: number,
  rowIndex: number,
  columnIndex: number,
  value: CellValue,
  alignment?: CellAlignment,
): Workbook {
  return pasteCells(workbook, sheetIndex, rowIndex, columnIndex, [[createCell(value, alignment)]]);
}

export function canPasteCells(sheet: Sheet, rowIndex: number, columnIndex: number, block: Cell[][]): boolean {
  const width = block[0]?.length ?? 0;
  return (
    width > 0 &&
    Number.isInteger(rowIndex) && rowIndex >= 0 &&
    Number.isInteger(columnIndex) && columnIndex >= 0 &&
    block.every((row, offset) =>
      row.length === width && (sheet.cells[rowIndex + offset]?.length ?? 0) >= columnIndex + width,
    )
  );
}

export function pasteCells(
  workbook: Workbook,
  sheetIndex: number,
  rowIndex: number,
  columnIndex: number,
  block: Cell[][],
): Workbook {
  const sheet = workbook.sheets[sheetIndex];
  if (!sheet || !canPasteCells(sheet, rowIndex, columnIndex, block)) return workbook;

  return {
    sheets: workbook.sheets.map((current, currentSheet) =>
      currentSheet === sheetIndex
        ? {
            ...current,
            cells: current.cells.map((row, currentRow) => {
              const pastedRow = block[currentRow - rowIndex];
              return pastedRow
                ? row.map((cell, currentColumn) => {
                    const pastedCell = pastedRow[currentColumn - columnIndex];
                    return pastedCell ? { ...pastedCell } : cell;
                  })
                : row;
            }),
          }
        : current,
    ),
  };
}
