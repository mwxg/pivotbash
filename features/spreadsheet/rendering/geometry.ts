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
export function measureLayers(table: HTMLTableElement, layers: readonly { bounds: CellBounds }[]) {
  const origin = table.getBoundingClientRect();
  const rows = table.tBodies[0]?.rows;
  // Share corners only within this pass. Editing can resize any column.
  const corners = new Map<Element, DOMRect>();
  function measure(cell: Element) {
    const existing = corners.get(cell);
    if (existing) return existing;
    const rect = cell.getBoundingClientRect();
    corners.set(cell, rect);
    return rect;
  }

  return layers.map(({ bounds }) => {
    const { firstRow, firstColumn, lastRow, lastColumn } = bounds;
    // Skip the row header and measure the inner content boxes.
    const first = rows?.[firstRow]?.cells[firstColumn + 1]?.firstElementChild;
    const last = rows?.[lastRow]?.cells[lastColumn + 1]?.firstElementChild;
    return first && last ? rangeRectangle(measure(first), measure(last), origin) : null;
  });
}
