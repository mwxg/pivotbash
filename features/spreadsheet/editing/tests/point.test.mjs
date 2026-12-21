import assert from "node:assert/strict";
import test from "node:test";
import { activeReferenceBounds, lockPointReference, mousePointAnchor, pointReference, resumeEditing } from "../point.ts";
import { editorArrow } from "../keyboard-point.ts";

const a1 = { rowIndex: 0, columnIndex: 0 };
const b5 = { rowIndex: 4, columnIndex: 1 };
const c1 = { rowIndex: 0, columnIndex: 2 };
const caret = start => ({ start, end: start });

test("F4 updates the pointed span through four cycles without disturbing the suffix or highlight", () => {
  const edit = { ...c1, mode: "edit", draft: "=SUM(A1,)+2" };
  const first = pointReference(edit, caret(8), b5, a1);
  let current = first;
  for (const address of ["$A$1:$B$5", "A$1:B$5", "$A1:$B5", "A1:B5"]) {
    current = lockPointReference(current);
    assert.equal(current.draft, "=SUM(A1," + address + ")+2");
    assert.deepEqual(current.point.referenceSpan, { start: 8, end: 8 + address.length });
    assert.deepEqual(activeReferenceBounds(current), activeReferenceBounds(first));
  }
  assert.deepEqual(current, first);
});

test("arrows and Shift+Click preserve locks through reversal, collapse and movement", () => {
  const sheet = { cells: Array.from({ length: 6 }, () => Array(4).fill({})) };
  const edit = { ...c1, mode: "enter", draft: "=SUM(" };
  let current = lockPointReference(pointReference(edit, caret(5), b5));
  for (const [rowIndex, shift, address] of [
    [1, true, "$B$5:$B$6"], [-1, true, "$B$5"], [-1, true, "$B$4:$B$5"], [-1, false, "$B$3"],
  ]) {
    const move = editorArrow(sheet, current, null, { rowIndex, columnIndex: 0 }, shift);
    current = pointReference(current, null, move.anchor, move.extent);
    assert.equal(current.draft, "=SUM(" + address);
  }
  current = lockPointReference(current);
  const extended = pointReference(current, null, mousePointAnchor(current, a1, true), a1);
  assert.equal(extended.draft, "=SUM(A$1:B$3");
  assert.equal(pointReference(extended, null, b5, b5, true).draft, "=SUM(B5");
  const typed = resumeEditing(current, current.draft + ",");
  assert.equal(pointReference(typed, caret(typed.draft.length), a1).draft, "=SUM(B$3,A1");
});

test("F4 and dragging after a typed colon only change the moving endpoint", () => {
  const edit = { ...c1, mode: "enter", draft: "=SUM(A$1:" };
  const locked = lockPointReference(pointReference(edit, caret(edit.draft.length), b5));
  assert.equal(locked.draft, "=SUM(A$1:$B$5");
  assert.equal(pointReference(locked, null, b5, c1).draft, "=SUM(A$1:$C$1");
});

test("Shift+Click extends only an active reference and keeps its original anchor", () => {
  const edit = { ...c1, mode: "enter", draft: "=SUM(" };
  assert.equal(mousePointAnchor(null, a1, true), null);
  assert.equal(mousePointAnchor(edit, a1, true), null);
  assert.equal(mousePointAnchor({ ...edit, mode: "edit" }, a1, true), null);
  const first = pointReference(edit, caret(5), b5);
  const extend = (current, target) =>
    pointReference(current, null, mousePointAnchor(current, target, true), target);
  const reverse = extend(first, a1);
  assert.equal(reverse.draft, "=SUM(A1:B5");
  const across = extend(reverse, { rowIndex: 19, columnIndex: 2 });
  assert.equal(across.draft, "=SUM(B5:C20");
  assert.equal(extend(across, b5).draft, "=SUM(B5");
  assert.equal(mousePointAnchor(across, a1, false), a1);
});

test("only the active reference is highlighted, from a single cell through a reverse drag", () => {
  const edit = { ...c1, mode: "enter", draft: "=SUM(D1:D3," };
  assert.equal(activeReferenceBounds(null), undefined);
  assert.equal(activeReferenceBounds(edit), undefined);
  const first = pointReference(edit, caret(edit.draft.length), b5);
  assert.deepEqual(activeReferenceBounds(first), { firstRow: 4, lastRow: 4, firstColumn: 1, lastColumn: 1 });
  const drag = pointReference(first, null, b5, a1);
  assert.deepEqual(activeReferenceBounds(drag), { firstRow: 0, lastRow: 4, firstColumn: 0, lastColumn: 1 });
  assert.equal(activeReferenceBounds(resumeEditing(drag, drag.draft + ")")), undefined);
});

test("pointing at either endpoint highlights the complete range including the typed endpoint", () => {
  const edit = { ...c1, mode: "edit", draft: "=SUM($A$1 : " };
  const expected = { firstRow: 0, lastRow: 4, firstColumn: 0, lastColumn: 1 };
  assert.deepEqual(activeReferenceBounds(pointReference(edit, caret(edit.draft.length), c1, b5)), expected);
  const replace = { ...edit, draft: "=SUM(C3 : B$5)" };
  assert.deepEqual(activeReferenceBounds(pointReference(replace, { start: 5, end: 7 }, a1)), expected);
});

test("successive cell picks replace only the pointed argument until an operator is typed", () => {
  const edit = { ...c1, mode: "edit", draft: "=SUM(A1,)+2" };
  const first = pointReference(edit, caret(8), { rowIndex: 11, columnIndex: 26 });
  assert.equal(first.draft, "=SUM(A1,AA12)+2");
  const second = pointReference(first, caret(12), b5);
  assert.equal(second.draft, "=SUM(A1,B5)+2");
  assert.deepEqual(second.point.referenceSpan, { start: 8, end: 10 });
  const typed = resumeEditing(second, "=SUM(A1,B5+)+2");
  const third = pointReference(typed, caret(11), a1);
  assert.deepEqual(resumeEditing(third), { ...c1, mode: "edit", draft: "=SUM(A1,B5+A1)+2" });
});

test("pointing keeps the original edit cell and replaces the active reference across a reverse drag", () => {
  const edit = { ...c1, mode: "enter", draft: "=SUM(" };
  const first = pointReference(edit, caret(5), b5);
  const drag = pointReference(first, caret(7), b5, a1);
  assert.deepEqual(drag, {
    ...c1, mode: "point", previousMode: "enter", draft: "=SUM(A1:B5",
    point: { anchor: b5, extent: a1, referenceSpan: { start: 5, end: 10 } },
  });
  assert.equal(pointReference(drag, null, a1).draft, "=SUM(A1");
  assert.equal(first.draft, "=SUM(B5");
  assert.equal(edit.draft, "=SUM(");
});

test("dragging across the anchor replaces changing address widths and preserves the suffix", () => {
  const edit = { ...c1, mode: "edit", draft: "=SUM(,10)*2" };
  const aa12 = { rowIndex: 11, columnIndex: 26 };
  let point = pointReference(edit, caret(5), b5);
  for (const [extent, address] of [[aa12, "B5:AA12"], [a1, "A1:B5"], [b5, "B5"], [c1, "B1:C5"]]) {
    point = pointReference(point, caret(point.point.referenceSpan.end), b5, extent);
    assert.equal(point.draft, `=SUM(${address},10)*2`);
    assert.deepEqual(point.point, { anchor: b5, extent, referenceSpan: { start: 5, end: 5 + address.length } });
  }
});

test("dragging a second endpoint preserves the typed start and earlier ranges", () => {
  const edit = { ...c1, mode: "enter", draft: "=SUM(A1:A3, $B$1:" };
  const first = pointReference(edit, caret(edit.draft.length), a1);
  const last = pointReference(first, null, a1, b5);
  assert.equal(last.draft, "=SUM(A1:A3, $B$1:B5");
  assert.equal(last.mode, "point");
  assert.deepEqual(resumeEditing(last, last.draft + ")"), { ...edit, draft: "=SUM(A1:A3, $B$1:B5)" });
});

test("typing returns to the previous mode and the next reference starts at the new caret", () => {
  for (const mode of ["enter", "edit"]) {
    const first = pointReference({ ...c1, mode, draft: "=" }, caret(1), a1);
    const typed = resumeEditing(first, "=A1+");
    assert.deepEqual(typed, { ...c1, mode, draft: "=A1+" });
    const next = pointReference(typed, caret(4), b5);
    assert.deepEqual(resumeEditing(next), { ...c1, mode, draft: "=A1+B5" });
  }
});

test("replacing selected text preserves the suffix and F2 drops pointing state", () => {
  const edit = { ...c1, mode: "edit", draft: "=SUM(A1:A10)+2" };
  const point = pointReference(edit, { start: 5, end: 11 }, a1);
  const expanded = pointReference(point, caret(7), a1, b5);
  assert.equal(expanded.previousMode, "edit");
  assert.deepEqual(resumeEditing(expanded), { ...edit, draft: "=SUM(A1:B5)+2" });
  const entered = pointReference({ ...c1, mode: "enter", draft: "=" }, caret(1), b5);
  assert.deepEqual(resumeEditing(entered, entered.draft, "edit"), { ...c1, mode: "edit", draft: "=B5" });
});

test("missing selections, plain text and completed operands cannot start pointing", () => {
  const edit = { ...c1, mode: "enter", draft: "=" };
  assert.equal(pointReference(edit, null, a1), null);
  assert.equal(pointReference({ ...edit, draft: "text" }, caret(4), a1), null);
  assert.equal(pointReference({ ...edit, draft: "=A1" }, caret(3), b5), null);
});
