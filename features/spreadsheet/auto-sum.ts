import { editCell, type Cell, type CellPosition } from "./cell.ts";
import { pointReference } from "./editing/point.ts";
import type { CellEdit } from "./editing/types";
import type { CellBounds } from "./ranges";
import type { Sheet } from "./workbook";

function suggestedRange(sheet: Sheet, { rowIndex, columnIndex }: CellPosition) {
  const numeric = (row: number, column: number) => typeof sheet.cells[row]?.[column]?.value === "number";
  let row = rowIndex;
  while (numeric(row - 1, columnIndex)) row--;
  if (row < rowIndex) return {
    anchor: { rowIndex: row, columnIndex },
    extent: { rowIndex: rowIndex - 1, columnIndex },
  };
  let column = columnIndex;
  while (numeric(rowIndex, column - 1)) column--;
  if (column < columnIndex) return {
    anchor: { rowIndex, columnIndex: column },
    extent: { rowIndex, columnIndex: columnIndex - 1 },
  };
  return null;
}

function sumDraft(position: CellPosition, range: ReturnType<typeof suggestedRange>): CellEdit {
  const edit = { ...position, mode: "enter", draft: "=SUM()" } as const;
  if (!range) return edit;
  const caret = edit.draft.length - 1;
  return pointReference(edit, { start: caret, end: caret }, range.anchor, range.extent) ?? edit;
}

function blank(cell: Cell | undefined) {
  return cell?.value === null && cell.formula === null;
}

export function autoSum(sheet: Sheet, bounds: CellBounds) {
  const { firstRow, lastRow, firstColumn, lastColumn } = bounds;
  if (firstRow === lastRow && firstColumn === lastColumn) {
    const position = { rowIndex: firstRow, columnIndex: firstColumn };
    const edit = sumDraft(position, suggestedRange(sheet, position));
    return { kind: "edit", edit, caret: edit.draft.length - 1 } as const;
  }

  const selection = sheet.cells.slice(firstRow, lastRow + 1)
    .map(row => row.slice(firstColumn, lastColumn + 1));
  const empty = selection.every(row => row.every(blank));
  if (empty && firstRow !== lastRow && firstColumn !== lastColumn) return null;
  const bottom = selection.at(-1)!.every(blank);
  const right = selection.every(row => blank(row.at(-1)));
  // A selected blank strip is a set of destinations. Otherwise use the selected
  // data, including an empty trailing row or column when provided.
  const horizontal = empty ? firstColumn === lastColumn :
    firstRow === lastRow || (firstColumn !== lastColumn && right && !bottom);
  const inside = horizontal ? right : bottom;
  const target = (horizontal ? lastColumn : lastRow) + (inside ? 0 : 1);
  const start = horizontal ? firstColumn : firstRow;
  const count = horizontal ? selection.length : selection[0].length;
  const totals: Cell[] = [];
  let hasTotal = false;
  for (let i = 0; i < count; i++) {
    const position = (offset: number) => horizontal
      ? { rowIndex: firstRow + i, columnIndex: offset }
      : { rowIndex: offset, columnIndex: firstColumn + i };
    const dest = position(target);
    const cell = sheet.cells[dest.rowIndex]?.[dest.columnIndex];
    if (!blank(cell)) return null;
    const range = empty ? suggestedRange(sheet, dest) : { anchor: position(start), extent: position(target - 1) };
    const numeric = horizontal
      ? selection[i].some(item => typeof item.value === "number")
      : selection.some(row => typeof row[i].value === "number");
    if (!range || (!empty && !numeric)) {
      totals.push(cell);
      continue;
    }
    totals.push(editCell(cell, sumDraft(dest, range).draft));
    hasTotal = true;
  }
  if (!hasTotal) return null;
  return {
    kind: "write" as const,
    rowIndex: horizontal ? firstRow : target,
    columnIndex: horizontal ? target : firstColumn,
    block: horizontal ? totals.map(cell => [cell]) : [totals],
  };
}
