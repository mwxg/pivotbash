import type { CellBounds } from "../ranges";

// Return disjoint, nonempty strips of the inclusive range outside the cutout.
export function subtractRange(range: CellBounds, cutout?: CellBounds): CellBounds[] {
  if (!cutout) return [range];
  const firstRow = Math.max(range.firstRow, cutout.firstRow);
  const lastRow = Math.min(range.lastRow, cutout.lastRow);
  const firstColumn = Math.max(range.firstColumn, cutout.firstColumn);
  const lastColumn = Math.min(range.lastColumn, cutout.lastColumn);
  if (firstRow > lastRow || firstColumn > lastColumn) return [range];

  const parts: CellBounds[] = [];
  if (range.firstRow < firstRow) parts.push({ ...range, lastRow: firstRow - 1 });
  if (lastRow < range.lastRow) parts.push({ ...range, firstRow: lastRow + 1 });
  if (range.firstColumn < firstColumn) {
    parts.push({ ...range, firstRow, lastRow, lastColumn: firstColumn - 1 });
  }
  if (lastColumn < range.lastColumn) {
    parts.push({ ...range, firstRow, lastRow, firstColumn: lastColumn + 1 });
  }
  return parts;
}
