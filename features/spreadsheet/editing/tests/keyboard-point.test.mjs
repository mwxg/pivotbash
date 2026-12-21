import assert from "node:assert/strict";
import test from "node:test";
import { createSheet } from "../../workbook.ts";
import { editorArrow, moveKeyboardReference } from "../keyboard-point.ts";
import { pointReference, resumeEditing } from "../point.ts";

const cell = (rowIndex, columnIndex) => ({ rowIndex, columnIndex });
const up = cell(-1, 0);
const down = cell(1, 0);
const left = cell(0, -1);
const right = cell(0, 1);
const sheet = createSheet(5, 4);
const edit = { ...cell(2, 2), mode: "enter", draft: "=SUM(" };
const caret = { start: 5, end: 5 };

function arrow(current, direction) {
  const end = current.draft.length;
  const selection = { start: end, end };
  const { anchor, extent } = editorArrow(sheet, current, selection, direction);
  return pointReference(current, selection, anchor, extent);
}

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
