import assert from "node:assert/strict";
import test from "node:test";
import { createEditorSelection } from "../editor-selection.ts";
import { insertReference } from "../reference-insertion.ts";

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
