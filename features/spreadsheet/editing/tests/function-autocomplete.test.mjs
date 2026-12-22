import assert from "node:assert/strict";
import test from "node:test";
import { autocompleteKey, editorQuery, functionQuery, insertFunction } from "../function-autocomplete.ts";
import { createEditorSelection } from "../editor-selection.ts";
import { editorArrow } from "../keyboard-point.ts";
import { lockPointReference, pointReference, resumeEditing } from "../point.ts";
import { worksheetReferences } from "../reference-highlighting.ts";
import { bookFromInputs } from "../../tests/helpers.mjs";

const query = (draft, caret = draft.length) => functionQuery(draft, { start: caret, end: caret });
const names = draft => query(draft)?.matches.map(item => item.name);

test("nested completion preserves earlier highlights and supports pointing, F4 and calculation", () => {
  const edit = { mode: "enter", draft: "=SUM(A1:A2,ma", rowIndex: 0, columnIndex: 2 };
  const original = worksheetReferences(edit, 2, 3);
  const next = insertFunction(edit.draft, query(edit.draft), 0);
  const accepted = resumeEditing(edit, next.draft);
  assert.deepEqual(worksheetReferences(accepted, 2, 3), original);
  const start = { rowIndex: 0, columnIndex: 1 };
  const end = { rowIndex: 1, columnIndex: 1 };
  const pointed = pointReference(accepted, next.selection, start, end);
  const locked = lockPointReference(pointed);
  assert.deepEqual(worksheetReferences(locked, 2, 3), worksheetReferences(pointed, 2, 3));
  const formula = locked.draft + "))";
  assert.equal(formula, "=SUM(A1:A2,MAX($B$1:$B$2))");
  const book = bookFromInputs(["2", "3", formula], ["4", "5", ""]);
  assert.equal(book.sheets[0].cells[0][2].value, 11);
});

test("Tab restores the active editor and hands arrows back to pointing or text editing", () => {
  for (const mode of ["enter", "edit"]) {
    const tracker = createEditorSelection();
    const edit = { draft: "=M", rowIndex: 1, columnIndex: 0, mode };
    const input = {
      value: edit.draft, selectionStart: 2, selectionEnd: 2, isConnected: true,
      focus() { this.focused = true; },
      setSelectionRange(start, end) { this.selectionStart = start; this.selectionEnd = end; },
    };
    tracker.capture(input);
    const matches = editorQuery(edit, tracker.read(), false);
    const { index } = autocompleteKey({ key: "ArrowDown" }, matches.matches.length, 0);
    const next = insertFunction(edit.draft, matches, index);
    const accepted = resumeEditing(edit, next.draft);
    tracker.request(next.draft, next.selection);
    input.value = next.draft;
    tracker.sync(next.draft);
    assert.equal(input.focused, true);
    assert.equal(input.value, "=MIN(");
    assert.deepEqual(tracker.read(), { start: 5, end: 5 });
    assert.equal(editorQuery(accepted, tracker.read(), false), null);
    const move = editorArrow({ cells: [[{}], [{}]] }, accepted, tracker.read(), { rowIndex: -1, columnIndex: 0 });
    if (mode === "enter") assert.deepEqual(move.extent, { rowIndex: 0, columnIndex: 0 });
    else assert.equal(move, "native");
  }
});

test("only Enter and Edit modes offer suggestions outside composition", () => {
  const selection = { start: 2, end: 2 };
  for (const mode of ["enter", "edit"]) {
    const edit = { mode, draft: "=M" };
    assert.equal(editorQuery(edit, selection, false).matches.length, 2);
    assert.equal(editorQuery(edit, selection, true), null);
  }
  assert.equal(editorQuery(null, selection, false), null);
  assert.equal(editorQuery({ mode: "point", draft: "=M" }, selection, false), null);
});

test("vertical navigation wraps, Tab accepts and Enter always passes through", () => {
  const key = (key, index) => autocompleteKey({ key }, 2, index);
  assert.deepEqual(key("ArrowUp", 0), { type: "select", index: 1 });
  assert.deepEqual(key("ArrowDown", 1), { type: "select", index: 0 });
  assert.deepEqual(key("ArrowDown", 0), { type: "select", index: 1 });
  assert.equal(key("Tab", 1).type, "accept");
  assert.equal(key("Enter", 1), null);
  for (const modifier of ["shiftKey", "ctrlKey", "altKey", "metaKey"]) {
    assert.equal(autocompleteKey({ key: "Tab", [modifier]: true }, 2, 0), null);
  }
});

test("Escape dismisses once and closed menus leave worksheet shortcuts alone", () => {
  assert.equal(autocompleteKey({ key: "Escape" }, 1, 0).type, "dismiss");
  for (const key of ["Escape", "Tab", "ArrowUp", "ArrowDown"]) {
    assert.equal(autocompleteKey({ key }, 0, 0), null);
  }
  assert.equal(autocompleteKey({ key: "ArrowLeft" }, 1, 0).type, "caret");
  assert.equal(autocompleteKey({ key: "F2" }, 1, 0).type, "edit");
  assert.equal(autocompleteKey({ key: "F4" }, 1, 0), null);
});

test("match registered names case-insensitively at valid operand positions", () => {
  assert.deepEqual(names("=co"), ["COUNT", "COUNTA"]);
  assert.deepEqual(names("=COUNT"), ["COUNT", "COUNTA"]);
  assert.deepEqual(names("=A1+  m"), ["MAX", "MIN"]);
  assert.deepEqual(names("=SUM(A1:A5,av"), ["AVERAGE"]);
  assert.deepEqual(names("=(Su"), ["SUM"]);
});

test("ignore text, addresses, range endpoints, invalid prefixes and noncollapsed selections", () => {
  for (const draft of ["", "=", "M", "=A1", "=$A", "=A$1", "=1E10", "=1M", "=SUM(", "=A1: M", "=XYZ", "=A1 M"]) {
    assert.equal(query(draft), null, draft);
  }
  assert.equal(query("=A1", 2), null);
  assert.equal(query("=M:A2", 2), null);
  assert.equal(functionQuery("=MA", { start: 1, end: 3 }), null);
});

test("accept a nested suggestion without adding a closing parenthesis or losing the suffix", () => {
  const draft = "=SUM(A1,m)";
  assert.deepEqual(insertFunction(draft, query(draft, 9), 1), {
    draft: "=SUM(A1,MIN()", selection: { start: 12, end: 12 },
  });
  assert.deepEqual(insertFunction("=su", query("=su"), 0), {
    draft: "=SUM(", selection: { start: 5, end: 5 },
  });
});

test("replace the entire identifier and reuse its opening parenthesis and spacing", () => {
  const draft = "=avErage (A1:A5)+B1";
  assert.deepEqual(insertFunction(draft, query(draft, 3), 0), {
    draft: "=AVERAGE (A1:A5)+B1", selection: { start: 10, end: 10 },
  });
});
