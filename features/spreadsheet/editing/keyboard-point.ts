import type { CellPosition, Sheet } from "../workbook";
import { dataBoundary } from "../navigation.ts";
import { canInsertReference } from "./reference-insertion.ts";
import type { CellEdit, TextSelection } from "./types";

// A blocked arrow must not commit an eligible draft.
export function moveKeyboardReference(
  sheet: Sheet,
  edit: CellEdit,
  direction: CellPosition,
  extend: boolean,
  jump = false,
) {
  const point = edit.mode === "point" ? edit.point : null;
  const origin = point?.extent ?? edit;
  const extent = jump ? dataBoundary(sheet, origin, direction) : {
    rowIndex: origin.rowIndex + direction.rowIndex,
    columnIndex: origin.columnIndex + direction.columnIndex,
  };
  if (extent.rowIndex === origin.rowIndex && extent.columnIndex === origin.columnIndex) return null;
  if (!sheet.cells[extent.rowIndex]?.[extent.columnIndex]) return null;

  return { anchor: extend && point ? point.anchor : extent, extent };
}

export function editorArrow(
  sheet: Sheet,
  edit: CellEdit,
  selection: TextSelection | null,
  direction: CellPosition,
  shiftKey = false,
  ctrlKey = false,
) {
  if (edit.mode === "edit" || (shiftKey && edit.mode !== "point")) return "native";
  if (edit.mode === "enter" && (!selection || !canInsertReference(edit.draft, selection))) {
    return ctrlKey ? "native" : "commit";
  }
  return moveKeyboardReference(sheet, edit, direction, shiftKey, ctrlKey) ?? "blocked";
}
