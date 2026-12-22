import type { Cell, CellPosition, Sheet } from "./workbook";

function occupied(cell: Cell) {
  return cell.formula !== null || cell.value !== null;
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
