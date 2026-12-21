import assert from "node:assert/strict";
import test from "node:test";
import { cycleReferenceLocks, lockDraftReference } from "../reference-locking.ts";

const caret = start => ({ start, end: start });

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
