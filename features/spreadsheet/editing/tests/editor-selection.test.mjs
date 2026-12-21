import assert from "node:assert/strict";
import test from "node:test";
import { createEditorSelection } from "../editor-selection.ts";
import { insertReference } from "../reference-insertion.ts";
import { activeReferenceBounds, pointFromEditor, resumeEditing } from "../point.ts";
import { bookFromInputs } from "../../tests/helpers.mjs";
import { editCell, pasteCells } from "../../workbook.ts";

function editor(value, start, end = start) {
  return {
    value, selectionStart: start, selectionEnd: end, isConnected: true, focuses: 0,
    focus() { this.focuses++; },
    setSelectionRange(from, to) {
      this.selectionStart = from;
      this.selectionEnd = to;
    },
  };
}

test("a reverse drag in the formula bar replaces selected text and commits to the original cell", () => {
  const book = bookFromInputs(["2", "3", "=SUM(A1)+1"], ["4", "5", ""]);
  const source = book.sheets[0].cells[0][2];
  const edit = { rowIndex: 0, columnIndex: 2, mode: "edit", draft: source.formula };
  const selection = createEditorSelection();
  const cell = editor(edit.draft, edit.draft.length);
  const bar = editor(edit.draft, 5, 7);
  selection.capture(cell);
  selection.capture(bar);
  const start = pointFromEditor(edit, selection, { rowIndex: 1, columnIndex: 1 });
  bar.value = start.draft;
  selection.sync(start.draft);
  const drag = pointFromEditor(start, selection, start.point.anchor, { rowIndex: 0, columnIndex: 0 });
  bar.value = drag.draft;
  selection.sync(drag.draft);
  assert.equal(drag.draft, "=SUM(A1:B2)+1");
  assert.deepEqual(selection.read(), { start: 10, end: 10 });
  assert.equal(cell.focuses, 0);
  assert.equal(bar.focuses, 2);
  assert.deepEqual(activeReferenceBounds(drag), { firstRow: 0, lastRow: 1, firstColumn: 0, lastColumn: 1 });
  const result = pasteCells(book, 0, drag.rowIndex, drag.columnIndex, [[editCell(source, drag.draft)]]);
  assert.equal(result.sheets[0].cells[0][2].value, 15);
  assert.equal(source.value, 3);
});

test("successive in-cell picks keep earlier operands and cancellation clears a pending restore", () => {
  const selection = createEditorSelection();
  const cell = editor("=", 1);
  selection.capture(cell);
  const edit = { rowIndex: 0, columnIndex: 2, mode: "enter", draft: cell.value };
  const first = pointFromEditor(edit, selection, { rowIndex: 0, columnIndex: 0 });
  cell.value = first.draft;
  selection.sync(first.draft);
  assert.deepEqual(selection.read(), { start: 3, end: 3 });
  const typed = resumeEditing(first, "=A1+");
  cell.value = typed.draft;
  cell.setSelectionRange(4, 4);
  selection.capture(cell);
  assert.equal(activeReferenceBounds(typed), undefined);
  const second = pointFromEditor(typed, selection, { rowIndex: 0, columnIndex: 1 });
  assert.equal(second.draft, "=A1+B1");
  selection.sync(undefined);
  assert.equal(selection.read(), null);
  assert.equal(cell.focuses, 1);
});

test("a completed expression leaves the editor alone for normal worksheet selection", () => {
  const selection = createEditorSelection();
  const cell = editor("=SUM(A1)", 8);
  selection.capture(cell);
  const edit = { rowIndex: 0, columnIndex: 2, mode: "edit", draft: cell.value };
  assert.equal(pointFromEditor(edit, selection, { rowIndex: 0, columnIndex: 1 }), null);
  selection.sync(edit.draft);
  assert.equal(cell.focuses, 0);
});

test("reference replacement restores the caret once in the most recently focused editor", () => {
  const selection = createEditorSelection();
  const cell = editor("=SUM(A1)+2", 10);
  const bar = editor(cell.value, 5, 7);
  selection.capture(cell);
  assert.deepEqual(selection.read(), { start: 10, end: 10 });
  selection.capture(bar);
  const result = insertReference(bar.value, selection.read(), { rowIndex: 11, columnIndex: 26 });
  assert.equal(result.draft, "=SUM(AA12)+2");
  selection.request(result.draft, { start: result.caret, end: result.caret });
  assert.equal(bar.focuses, 0);
  bar.value = result.draft;
  selection.sync(result.draft);
  selection.sync(result.draft);
  assert.deepEqual(selection.read(), { start: 9, end: 9 });
  assert.equal(bar.focuses, 1);
  assert.equal(cell.focuses, 0);
});

test("native edits and switching inputs cancel queued restoration", () => {
  const selection = createEditorSelection();
  const cell = editor("=A1", 3);
  const bar = editor(cell.value, 1);
  selection.capture(cell);
  selection.request(cell.value, { start: 0, end: 3 });
  selection.capture(bar);
  selection.sync(bar.value);
  selection.request(bar.value, { start: 0, end: 3 });
  selection.request(bar.value);
  selection.sync(bar.value);
  assert.deepEqual(selection.read(), { start: 1, end: 1 });
  assert.equal(cell.focuses + bar.focuses, 0);
});

test("ending an edit clears the selection even when the next draft is identical", () => {
  const selection = createEditorSelection();
  const bar = editor("=A1", 3);
  selection.capture(bar);
  selection.request(bar.value, { start: 1, end: 3 });
  selection.sync(undefined);
  assert.equal(selection.read(), null);
  selection.capture(bar);
  selection.sync(bar.value);
  assert.equal(bar.focuses, 0);
});

test("detached inputs and superseded drafts cannot steal focus", () => {
  const selection = createEditorSelection();
  const cell = editor("=B2", 3);
  selection.capture(cell);
  selection.request("=A1", { start: 1, end: 3 });
  selection.sync(cell.value);
  selection.request(cell.value, { start: 1, end: 3 });
  cell.isConnected = false;
  selection.sync(cell.value);
  assert.equal(cell.focuses, 0);
});
