import { columnLabel, type CellPosition } from "../cell.ts";
import { formulaError, type FormulaError } from "./errors.ts";

export type CellReference = CellPosition & {
  absoluteRow: boolean;
  absoluteColumn: boolean;
};

export function parseReference(text: string): CellReference | null {
  const match = /^(\$?)([A-Za-z]+)(\$?)([1-9]\d*)$/.exec(text);
  if (!match) return null;

  const [, columnLock, letters, rowLock, digits] = match;
  let column = 0;
  for (const letter of letters.toUpperCase()) {
    column = column * 26 + letter.charCodeAt(0) - 64;
    if (!Number.isSafeInteger(column)) return null;
  }
  const row = Number(digits);
  if (!Number.isSafeInteger(row)) return null;
  return {
    rowIndex: row - 1,
    columnIndex: column - 1,
    absoluteRow: rowLock === "$",
    absoluteColumn: columnLock === "$",
  };
}

export function formatReference(reference: CellReference): string {
  const { rowIndex, columnIndex, absoluteRow, absoluteColumn } = reference;
  return (absoluteColumn ? "$" : "") + columnLabel(columnIndex) +
    (absoluteRow ? "$" : "") + (rowIndex + 1);
}

export type SheetBounds = { rowCount: number; columnCount: number };

export function translateReference(
  reference: CellReference,
  rowOffset: number,
  columnOffset: number,
  bounds?: SheetBounds,
): CellReference | FormulaError {
  const rowIndex = reference.rowIndex + (reference.absoluteRow ? 0 : rowOffset);
  const columnIndex = reference.columnIndex + (reference.absoluteColumn ? 0 : columnOffset);
  if (rowIndex < 0 || columnIndex < 0 ||
      !Number.isSafeInteger(rowIndex + 1) || !Number.isSafeInteger(columnIndex + 1) ||
      (bounds && (rowIndex >= bounds.rowCount || columnIndex >= bounds.columnCount))) {
    return formulaError("#REF!");
  }
  return { ...reference, rowIndex, columnIndex };
}
