import assert from "node:assert/strict";
import test from "node:test";
import { cycleReferenceLocks, lockDraftReference } from "../reference-locking.ts";
import { preparePasteBlock } from "../../clipboard.ts";
import { fillCells } from "../../fill.ts";
import { parseRange } from "../../ranges.ts";
import { bookFromInputs } from "../../tests/helpers.mjs";
import { pasteCells } from "../../workbook.ts";

const caret = start => ({ start, end: start });

test("F4 mixed locks produce the same calculated result through copy and two-axis fill", () => {
  let state = { draft: "=A2*B1", selection: caret(3) };
  for (let i = 0; i < 3; i++) state = lockDraftReference(state.draft, state.selection);
  state = lockDraftReference(state.draft, caret(state.draft.length));
  state = lockDraftReference(state.draft, state.selection);
  assert.equal(state.draft, "=$A2*B$1");
  const book = bookFromInputs(["", "2", "3"], ["4", state.draft, ""], ["5", "", ""]);
  const down = fillCells(book, 0, parseRange("B2:B3"), "down");
  const filled = fillCells(down, 0, parseRange("B2:C3"), "right");
  const sheet = book.sheets[0];
  const block = preparePasteBlock({
    kind: "copy", source: { rowIndex: 1, columnIndex: 1 }, block: [[sheet.cells[1][1]]],
  }, { rowIndex: 2, columnIndex: 2 }, sheet);
  const copied = pasteCells(book, 0, 2, 2, block);
  for (const result of [copied, filled]) {
    const cell = result.sheets[0].cells[2][2];
    assert.equal(cell.formula, "=$A3*C$1");
    assert.equal(cell.value, 15);
  }
});

test("a caret targets one endpoint and tracks letters and digits across repeated presses", () => {
  let state = { draft: "=SUM(AA100:B5)", selection: caret(8) };
  for (const [address, offset] of [["$AA$100", 10], ["AA$100", 9], ["$AA100", 9], ["AA100", 8]]) {
    state = lockDraftReference(state.draft, state.selection);
    assert.deepEqual(state, { draft: "=SUM(" + address + ":B5)", selection: caret(offset) });
  }
  assert.equal(lockDraftReference("=A1+B2", caret(4)).draft, "=A1+$B$2");
  assert.equal(lockDraftReference("=A1+B2", caret(3)).draft, "=$A$1+B2");
});

test("a selected range stays selected in an incomplete nested formula", () => {
  const draft = "=MAX(A1,SUM(B2 : $C$3";
  const start = draft.indexOf("B2");
  const first = lockDraftReference(draft, { start, end: draft.length });
  assert.equal(first.draft, "=MAX(A1,SUM($B$2 : C$3");
  assert.deepEqual(first.selection, { start, end: first.draft.length });
  assert.equal(lockDraftReference(first.draft, first.selection).draft, "=MAX(A1,SUM(B$2 : $C3");
  assert.deepEqual(lockDraftReference("=SUM(AA100:", caret(10)), {
    draft: "=SUM($AA$100:", selection: caret(12),
  });
});

test("ignore function names, numbers, partial addresses and unrelated selections", () => {
  for (const [draft, start, end = start] of [
    ["=LOG10(A1)", 6], ["=1E10", 5], ["=12A1", 5], ["=A0", 3], ["A1", 2],
    ["=SUM(A1)", 8], ["=A1+", 4], ["=AA10", 2, 5], ["=A1+B2", 1, 6], ["=A1:", 4],
  ]) assert.equal(lockDraftReference(draft, { start, end }), null, draft);
});

test("F4 cycles all four states and returns to the original address", () => {
  let address = "AA100";
  for (const expected of ["$AA$100", "AA$100", "$AA100", "AA100"]) {
    address = cycleReferenceLocks(address);
    assert.equal(address, expected);
  }
});

test("range endpoints cycle independently without changing order or spacing", () => {
  assert.equal(cycleReferenceLocks("A1:B5"), "$A$1:$B$5");
  assert.equal(cycleReferenceLocks("$B$5 : A1"), "B$5 : $A$1");
  assert.equal(cycleReferenceLocks("A$1:$B5"), "$A1:B5");
});

test("invalid references and partial ranges are left alone", () => {
  for (const text of ["", "SUM", "A0", "A1:", ":B2", "A1:B2:C3", "A1+B2", "$$A1", "A1:B0"]) {
    assert.equal(cycleReferenceLocks(text), null);
  }
});
