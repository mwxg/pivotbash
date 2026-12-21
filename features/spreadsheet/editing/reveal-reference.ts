import type { CellPosition } from "../cell";

function scrollDelta(start: number, end: number, min: number, max: number) {
  if (start <= min && end >= max) return 0;
  if (start < min) return start - min;
  if (end > max) return Math.min(start - min, end - max);
  return 0;
}

// Scroll only the worksheet, keeping focus on the editor even when it moves off screen.
export function revealReference(table: HTMLTableElement, { rowIndex, columnIndex }: CellPosition) {
  const viewport = table.parentElement;
  const corner = table.tHead?.rows[0]?.cells[0];
  const cell = table.tBodies[0]?.rows[rowIndex]?.cells[columnIndex + 1];
  if (!viewport || !corner || !cell) return;

  const bounds = viewport.getBoundingClientRect();
  const header = corner.getBoundingClientRect();
  const target = cell.getBoundingClientRect();
  const dx = scrollDelta(target.left, target.right, header.right, bounds.left + viewport.clientWidth);
  const dy = scrollDelta(target.top, target.bottom, header.bottom, bounds.top + viewport.clientHeight);
  if (dx) viewport.scrollLeft += dx;
  if (dy) viewport.scrollTop += dy;
}
