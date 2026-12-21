import type { CellPosition } from "../cell";
import { parseReference } from "../formulas/references.ts";
import { cellBounds } from "../ranges.ts";
import type { createEditorSelection } from "./editor-selection";
import { insertReference } from "./reference-insertion.ts";
import { lockDraftReference } from "./reference-locking.ts";
import type { CellEdit, TextSelection } from "./types";

export function mousePointAnchor(edit: CellEdit | null, target: CellPosition, shiftKey: boolean) {
  if (!edit) return null;
  if (!shiftKey) return target;
  return edit.mode === "point" ? edit.point.anchor : null;
}

export function activeReferenceBounds(edit: CellEdit | null) {
  if (edit?.mode !== "point") return undefined;
  const { anchor, extent, referenceSpan } = edit.point;
  // When pointing after a typed colon, only the moving endpoint is in the inserted span.
  const before = edit.draft.slice(0, referenceSpan.start).trimEnd();
  const after = edit.draft.slice(referenceSpan.end).trimStart();
  const endpoint = before.endsWith(":")
    ? before.slice(0, -1).trimEnd().match(/[A-Za-z0-9$]+$/)?.[0]
    : after.match(/^:\s*([A-Za-z0-9$]+)/)?.[1];
  const fixed = endpoint ? parseReference(endpoint) : null;
  return cellBounds(fixed ?? anchor, extent);
}

export function lockPointReference(edit: Extract<CellEdit, { mode: "point" }>) {
  const next = lockDraftReference(edit.draft, edit.point.referenceSpan);
  if (!next) return null;
  return {
    ...edit,
    draft: next.draft,
    point: { ...edit.point, referenceSpan: next.selection },
  };
}

export function pointReference(
  edit: CellEdit,
  selection: TextSelection | null,
  anchor: CellPosition,
  extent: CellPosition = anchor,
  fresh = false,
) {
  // Once pointing, replace the last address rather than appending at the restored caret.
  const span = edit.mode === "point" ? edit.point.referenceSpan : selection;
  if (!span) return null;
  // Both ends of a pointed range share locks. A typed endpoint lies outside this span.
  const locks = edit.mode === "point" && !fresh
    ? parseReference(edit.draft.slice(span.start, span.end).split(":")[0])
    : null;
  const insertion = insertReference(edit.draft, span, anchor, extent, locks);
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

export function pointFromEditor(
  edit: CellEdit,
  editor: ReturnType<typeof createEditorSelection>,
  anchor: CellPosition,
  extent: CellPosition = anchor,
  fresh = false,
) {
  const next = pointReference(edit, editor.read(), anchor, extent, fresh);
  if (!next) return null;
  const caret = next.point.referenceSpan.end;
  editor.request(next.draft, { start: caret, end: caret });
  return next;
}

export function resumeEditing(
  edit: CellEdit,
  draft = edit.draft,
  mode = edit.mode === "point" ? edit.previousMode : edit.mode,
): CellEdit {
  return { rowIndex: edit.rowIndex, columnIndex: edit.columnIndex, draft, mode };
}
