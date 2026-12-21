import type { CellPosition, Sheet } from "../workbook";
import type { CellEdit } from "./types";

// The caller checks insertion eligibility first. A blocked arrow must not commit the draft.
export function moveKeyboardReference(
  sheet: Sheet,
  edit: CellEdit,
  direction: CellPosition,
  extend: boolean,
) {
  const point = edit.mode === "point" ? edit.point : null;
  const origin = point?.extent ?? edit;
  const extent = {
    rowIndex: origin.rowIndex + direction.rowIndex,
    columnIndex: origin.columnIndex + direction.columnIndex,
  };
  if (!sheet.cells[extent.rowIndex]?.[extent.columnIndex]) return null;

  return { anchor: extend && point ? point.anchor : extent, extent };
}
