import type { CellPosition } from "./cell";
import { parseReference } from "./formulas/references.ts";

// Both endpoints are inclusive and zero-based.
export type CellBounds = {
  firstRow: number;
  lastRow: number;
  firstColumn: number;
  lastColumn: number;
};

export function cellBounds(start: CellPosition, end: CellPosition): CellBounds {
  return {
    firstRow: Math.min(start.rowIndex, end.rowIndex),
    lastRow: Math.max(start.rowIndex, end.rowIndex),
    firstColumn: Math.min(start.columnIndex, end.columnIndex),
    lastColumn: Math.max(start.columnIndex, end.columnIndex),
  };
}

export function parseRange(address: string): CellBounds | null {
  if (address.includes("$")) return null;
  const parts = address.split(":");
  if (parts.length > 2) return null;

  const start = parseReference(parts[0]);
  const end = parts.length === 1 ? start : parseReference(parts[1]);
  return start && end ? cellBounds(start, end) : null;
}
