import type { CellPosition } from "../cell";
import { insertReference } from "./reference-insertion.ts";
import type { CellEdit, TextSelection } from "./types";

export function pointReference(
  edit: CellEdit,
  selection: TextSelection | null,
  anchor: CellPosition,
  extent: CellPosition = anchor,
) {
  // Once pointing, replace the last address rather than appending at the restored caret.
  const span = edit.mode === "point" ? edit.point.referenceSpan : selection;
  if (!span) return null;
  const insertion = insertReference(edit.draft, span, anchor, extent);
  if (!insertion) return null;

  return {
    rowIndex: edit.rowIndex,
    columnIndex: edit.columnIndex,
    draft: insertion.draft,
    mode: "point",
    previousMode: edit.mode === "point" ? edit.previousMode : edit.mode,
    point: { anchor, extent, referenceSpan: insertion.referenceSpan },
  } satisfies CellEdit;
}

export function resumeEditing(
  edit: CellEdit,
  draft = edit.draft,
  mode = edit.mode === "point" ? edit.previousMode : edit.mode,
): CellEdit {
  return { rowIndex: edit.rowIndex, columnIndex: edit.columnIndex, draft, mode };
}
