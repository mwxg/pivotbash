import type { CellBounds } from "../ranges";

type Edges = Pick<DOMRect, "left" | "top" | "right" | "bottom">;

export function rangeRectangle(start: Edges, end: Edges, origin: Pick<Edges, "left" | "top">) {
  const left = Math.min(start.left, end.left);
  const top = Math.min(start.top, end.top);
  return {
    x: left - origin.left,
    y: top - origin.top,
    width: Math.max(start.right, end.right) - left,
    height: Math.max(start.bottom, end.bottom) - top,
  };
}

// The table starts at the scroll content origin. Subtracting its position
// cancels scrolling without measuring the viewport or listening to scroll.
export function measureRange(table: HTMLTableElement, bounds: CellBounds) {
  const { firstRow, firstColumn, lastRow, lastColumn } = bounds;
  const rows = table.tBodies[0]?.rows;
  // Skip the row header and use the same inner box as the cell decorations.
  const first = rows?.[firstRow]?.cells[firstColumn + 1]?.firstElementChild;
  const last = rows?.[lastRow]?.cells[lastColumn + 1]?.firstElementChild;
  if (!first || !last) return null;

  const start = first.getBoundingClientRect();
  const end = first === last ? start : last.getBoundingClientRect();
  return rangeRectangle(start, end, table.getBoundingClientRect());
}
