import type { Cell, CellPosition, Sheet } from "./workbook";
import type { CellBounds } from "./ranges";

function occupied(cell: Cell) {
  return cell.formula !== null || cell.value !== null;
}

export function selectionExtent(anchor: CellPosition, active: CellPosition, target: CellPosition): CellPosition {
  // Only constrain axes where the active cell is offset from the anchor.
  // On a shared axis the selection can freely reverse through the anchor.
  function limit(start: number, focus: number, end: number) {
    if (start < focus) return Math.max(focus, end);
    if (start > focus) return Math.min(focus, end);
    return end;
  }

  return {
    rowIndex: limit(anchor.rowIndex, active.rowIndex, target.rowIndex),
    columnIndex: limit(anchor.columnIndex, active.columnIndex, target.columnIndex),
  };
}

export function currentRegion({ cells }: Sheet, origin: CellPosition): CellBounds | null {
  const { rowIndex, columnIndex } = origin;
  if (!cells[rowIndex]?.[columnIndex]) return null;
  let firstRow = rowIndex, lastRow = rowIndex;
  let firstColumn = columnIndex, lastColumn = columnIndex;

  function hasRowData(row: number, left: number, right: number) {
    for (let column = left; column <= right; column++) {
      if (occupied(cells[row][column])) return true;
    }
    return false;
  }

  function hasColumnData(column: number) {
    for (let row = firstRow; row <= lastRow; row++) {
      if (occupied(cells[row][column])) return true;
    }
    return false;
  }

  // Include touching corners. A wider rectangle can expose data beyond
  // a previously empty edge, so revisit all four sides until stable.
  const width = cells[rowIndex].length;
  while (true) {
    const left = Math.max(0, firstColumn - 1);
    const right = Math.min(width - 1, lastColumn + 1);
    const up = firstRow > 0 && hasRowData(firstRow - 1, left, right);
    const down = lastRow + 1 < cells.length && hasRowData(lastRow + 1, left, right);
    if (up) firstRow--;
    if (down) lastRow++;
    const expandLeft = left < firstColumn && hasColumnData(left);
    const expandRight = right > lastColumn && hasColumnData(right);
    if (expandLeft) firstColumn--;
    if (expandRight) lastColumn++;
    if (!up && !down && !expandLeft && !expandRight) break;
  }

  // A blank origin can be a hole inside a table, but never a separator.
  if (!hasRowData(rowIndex, firstColumn, lastColumn) || !hasColumnData(columnIndex)) return null;
  return { firstRow, lastRow, firstColumn, lastColumn };
}

type Shortcut = Pick<KeyboardEvent, "key" | "code" | "ctrlKey" | "shiftKey" | "altKey" | "metaKey">;

export function isRegionShortcut(event: Shortcut) {
  if (!event.ctrlKey || event.metaKey || event.altKey) return false;
  return event.key === "*" ||
    (event.shiftKey && (event.code === "Digit8" || event.key === "8"));
}

export function selectAllTarget(sheet: Sheet, active: CellPosition, selection: CellBounds) {
  const region = currentRegion(sheet, active);
  if (!region) return "sheet";
  const covered = selection.firstRow <= region.firstRow && selection.lastRow >= region.lastRow &&
    selection.firstColumn <= region.firstColumn && selection.lastColumn >= region.lastColumn;
  return covered ? "sheet" : region;
}

export function worksheetBoundary(sheet: Sheet, origin: CellPosition, key: string, ctrl: boolean): CellPosition | null {
  if (key === "Home") return { rowIndex: ctrl ? 0 : origin.rowIndex, columnIndex: 0 };
  if (key !== "End" || !ctrl) return null;

  let rowIndex = 0;
  let columnIndex = 0;
  sheet.cells.forEach((row, rowNumber) => {
    const last = row.findLastIndex(occupied);
    if (last >= 0) {
      rowIndex = rowNumber;
      columnIndex = Math.max(columnIndex, last);
    }
  });
  return { rowIndex, columnIndex };
}

export function dataBoundary(sheet: Sheet, origin: CellPosition, direction: CellPosition): CellPosition {
  let { rowIndex, columnIndex } = origin;
  const start = sheet.cells[rowIndex]?.[columnIndex];
  if (!start || Math.abs(direction.rowIndex) + Math.abs(direction.columnIndex) !== 1) return origin;
  const nextCell = () => sheet.cells[rowIndex + direction.rowIndex]?.[columnIndex + direction.columnIndex];
  const adjacent = nextCell();
  if (!adjacent) return origin;
  // Within contiguous data stop at its last cell. Otherwise seek the next occupied cell.
  const followData = occupied(start) && occupied(adjacent);
  let next = adjacent;
  while (next) {
    if (followData && !occupied(next)) break;
    rowIndex += direction.rowIndex;
    columnIndex += direction.columnIndex;
    if (!followData && occupied(next)) break;
    next = nextCell();
  }
  return { rowIndex, columnIndex };
}

// Worksheet rows have uniform height. Keep the destination at the same vertical
// position where possible, even when a page ends partway through a row.
export function pageTarget(table: HTMLTableElement, origin: CellPosition, key: "PageUp" | "PageDown") {
  const viewport = table.parentElement;
  const rows = table.tBodies[0]?.rows;
  const row = rows?.[origin.rowIndex];
  const header = table.tHead;
  if (!viewport || !row || !header) return null;
  const height = row.getBoundingClientRect().height;
  if (!height) return null;
  const available = viewport.clientHeight - header.getBoundingClientRect().height;
  const step = Math.max(1, Math.floor(available / height));
  const offset = key === "PageUp" ? -step : step;
  const rowIndex = Math.max(0, Math.min(rows.length - 1, origin.rowIndex + offset));
  return {
    target: { rowIndex, columnIndex: origin.columnIndex },
    scrollBy: (rowIndex - origin.rowIndex) * height,
  };
}
