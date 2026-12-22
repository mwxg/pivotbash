import assert from "node:assert/strict";
import test from "node:test";
import { createSheet } from "../../workbook.ts";
import { editorArrow, moveKeyboardReference } from "../keyboard-point.ts";
import { lockPointReference, pointReference, resumeEditing } from "../point.ts";
import { bookFromInputs } from "../../tests/helpers.mjs";

const cell = (rowIndex, columnIndex) => ({ rowIndex, columnIndex });
const up = cell(-1, 0);
const down = cell(1, 0);
const left = cell(0, -1);
const right = cell(0, 1);
const sheet = createSheet(5, 4);
const edit = { ...cell(2, 2), mode: "enter", draft: "=SUM(" };
const caret = { start: 5, end: 5 };

test("Ctrl+Arrow starts pointing and Ctrl+Shift extends a locked reference to the data boundary", () => {
  const data = bookFromInputs(["1"], ["2"], ["3"], [""]).sheets[0];
  const start = { ...edit, ...cell(3, 0) };
  const first = editorArrow(data, start, caret, up, false, true);
  assert.deepEqual(first.extent, cell(2, 0));
  const locked = lockPointReference(pointReference(start, caret, first.anchor));
  const range = editorArrow(data, locked, null, up, true, true);
  const expanded = pointReference(locked, null, range.anchor, range.extent);
  assert.equal(expanded.draft, "=SUM($A$1:$A$3");
  assert.equal(editorArrow(data, expanded, null, up, true, true), "blocked");
  const moved = editorArrow(data, expanded, null, down, false, true);
  assert.equal(pointReference(expanded, null, moved.anchor, moved.extent).draft, "=SUM($A$3");
});

test("Ctrl+Arrow keeps native word movement in text and completed formulas", () => {
  for (const current of [{ ...edit, mode: "edit" }, { ...edit, draft: "=A1" }, { ...edit, draft: "text" }]) {
    const end = current.draft.length;
    for (const extend of [false, true]) {
      assert.equal(editorArrow(sheet, current, { start: end, end }, left, extend, true), "native");
    }
  }
});

function arrow(current, direction, shiftKey = false) {
  const end = current.draft.length;
  const selection = { start: end, end };
  const { anchor, extent } = editorArrow(sheet, current, selection, direction, shiftKey);
  return pointReference(current, selection, anchor, extent);
}

test("Shift+Arrow preserves native text selection until pointing begins", () => {
  assert.equal(editorArrow(sheet, edit, caret, left, true), "native");
  assert.equal(editorArrow(sheet, { ...edit, mode: "edit" }, caret, right, true), "native");
});

test("repeated Shift+Arrow extends to the edge, contracts and reverses without moving the anchor", () => {
  let current = arrow(edit, left);
  for (const [direction, address] of [[up, "B2:B3"], [up, "B1:B3"]]) {
    current = arrow(current, direction, true);
    assert.equal(current.draft, "=SUM(" + address);
  }
  assert.equal(editorArrow(sheet, current, null, up, true), "blocked");
  for (const address of ["B2:B3", "B3", "B3:B4"]) {
    current = arrow(current, down, true);
    assert.equal(current.draft, "=SUM(" + address);
  }
  assert.equal(arrow(current, right).draft, "=SUM(C4");
});

test("keyboard and mouse extensions share the first picked cell", () => {
  const picked = pointReference({ ...edit, mode: "edit" }, caret, cell(0, 0), cell(2, 1));
  const wider = arrow(picked, right, true);
  assert.equal(wider.draft, "=SUM(A1:C3");
  const clicked = pointReference(wider, null, wider.point.anchor, cell(4, 3));
  const shorter = arrow(clicked, up, true);
  assert.equal(shorter.draft, "=SUM(A1:D4");
  assert.equal(resumeEditing(shorter).mode, "edit");
});

test("arrows replace the pointed address and restart from the editing cell after an operator", () => {
  const start = { ...edit, ...cell(0, 2), draft: "=" };
  const first = arrow(start, left);
  assert.equal(first.draft, "=B1");
  const second = arrow(first, left);
  assert.equal(second.draft, "=A1");
  const last = arrow(resumeEditing(second, second.draft + "+"), left);
  assert.equal(last.draft, "=A1+B1");
  assert.deepEqual(resumeEditing(last), { ...start, draft: "=A1+B1" });
});

test("Edit preserves native arrows, but arrows move a mouse-picked range from its extent", () => {
  const text = { ...edit, mode: "edit" };
  assert.equal(editorArrow(sheet, text, caret, left), "native");
  const picked = pointReference(text, caret, cell(0, 0), cell(3, 1));
  const moved = arrow(picked, right);
  assert.equal(moved.draft, "=SUM(C4");
  assert.equal(resumeEditing(moved).mode, "edit");
});

test("only eligible entry and active pointing consume arrows at the worksheet edge", () => {
  const edge = { ...edit, ...cell(0, 0) };
  assert.equal(editorArrow(sheet, edge, caret, up), "blocked");
  const picked = pointReference(edit, caret, cell(0, 0));
  assert.equal(editorArrow(sheet, picked, null, left), "blocked");
  for (const draft of ["hello", "123", "=A1", "=SUM(A1:A5)"]) {
    const end = draft.length;
    const selection = { start: end, end };
    assert.equal(editorArrow(sheet, { ...edge, draft }, selection, up), "commit");
    assert.equal(editorArrow(sheet, { ...edit, draft }, selection, right), "commit");
  }
});

for (const [name, direction, initial, extended] of [
  ["up", up, cell(1, 2), cell(1, 1)],
  ["down", down, cell(3, 2), cell(3, 1)],
  ["left", left, cell(2, 1), cell(2, 0)],
  ["right", right, cell(2, 3), cell(2, 2)],
]) {
  test(`point ${name} from the editing cell or extend from the active endpoint`, () => {
    assert.deepEqual(moveKeyboardReference(sheet, edit, direction, false), {
      anchor: initial, extent: initial,
    });
    const anchor = cell(0, 0);
    const current = pointReference(edit, caret, anchor, cell(2, 1));
    assert.deepEqual(moveKeyboardReference(sheet, current, direction, true), {
      anchor, extent: extended,
    });
  });
}

test("contract and cross the anchor on both axes, then collapse from the moving endpoint", () => {
  let current = pointReference(edit, caret, cell(1, 1), cell(2, 2));
  for (const [direction, extend, address] of [
    [up, true, "B2:C2"],
    [left, true, "B2"],
    [left, true, "A2:B2"],
    [up, true, "A1:B2"],
    [right, false, "B1"],
    [right, true, "B1:C1"],
  ]) {
    const before = structuredClone(current);
    const { anchor, extent } = moveKeyboardReference(sheet, current, direction, extend);
    assert.deepEqual(current, before);
    current = pointReference(current, null, anchor, extent);
    assert.equal(current.draft, "=SUM(" + address);
  }
});

test("moving after a typed colon replaces only the second endpoint", () => {
  const typed = { ...edit, draft: "=SUM($A$1:" };
  const current = pointReference(typed, { start: 10, end: 10 }, cell(1, 1));
  const { anchor, extent } = moveKeyboardReference(sheet, current, right, true);
  assert.equal(pointReference(current, null, anchor, extent).draft, "=SUM($A$1:C2");
});

test("blocked arrows leave the reference intact at every sheet edge", () => {
  for (const [edge, direction] of [
    [cell(0, 2), up], [cell(4, 2), down], [cell(2, 0), left], [cell(2, 3), right],
  ]) {
    assert.equal(moveKeyboardReference(sheet, { ...edit, ...edge }, direction, false), null);
    const current = pointReference(edit, caret, cell(1, 1), edge);
    const before = structuredClone(current);
    assert.equal(moveKeyboardReference(sheet, current, direction, false), null);
    assert.equal(moveKeyboardReference(sheet, current, direction, true), null);
    assert.deepEqual(current, before);
  }
});

test("a single-cell sheet blocks every initial arrow", () => {
  const single = createSheet(1, 1);
  for (const direction of [up, down, left, right]) {
    assert.equal(moveKeyboardReference(single, { ...edit, ...cell(0, 0) }, direction, false), null);
  }
});
