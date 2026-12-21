import assert from "node:assert/strict";
import test from "node:test";
import { createSheet } from "../../workbook.ts";
import { moveKeyboardReference } from "../keyboard-point.ts";
import { pointReference } from "../point.ts";

const cell = (rowIndex, columnIndex) => ({ rowIndex, columnIndex });
const up = cell(-1, 0);
const down = cell(1, 0);
const left = cell(0, -1);
const right = cell(0, 1);
const sheet = createSheet(5, 4);
const edit = { ...cell(2, 2), mode: "enter", draft: "=SUM(" };
const caret = { start: 5, end: 5 };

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
