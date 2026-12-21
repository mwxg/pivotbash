import assert from "node:assert/strict";
import test from "node:test";
import { canInsertReference, insertReference } from "../reference-insertion.ts";

const a1 = { rowIndex: 0, columnIndex: 0 };
const b5 = { rowIndex: 4, columnIndex: 1 };
const aa12 = { rowIndex: 11, columnIndex: 26 };
const caret = start => ({ start, end: start });

test("incomplete formulas accept references where an operand is expected", () => {
  for (const draft of ["=", "= (", "=SUM(", "=SUM(A1, ", "=SUM($A$1: ", "=MAX(1, sum(2,",
    "=A1+", "=A1-", "=A1*", "=A1/", "=A1^", "=-", "=SUM(A1:A2)%+"]) {
    assert.equal(canInsertReference(draft, caret(draft.length)), true, draft);
  }
});

test("plain text, completed operands and malformed prefixes reject insertion", () => {
  for (const draft of ["", "Hello", "Hello=", "=100", "=A1", "=SUM(A1:A5)", "=10%", "=1E-",
    "=SUM", "=A1,", "=SUM(,", "=A1:B2:", "=1:", "=1+)", "=#REF!"]) {
    assert.equal(canInsertReference(draft, caret(draft.length)), false, draft);
  }
});

test("invalid selections, split tokens and invalid coordinates leave the draft alone", () => {
  for (const selection of [caret(-1), caret(0), caret(1.5), caret(5), { start: 3, end: 2 },
    caret(1), caret(2), { start: 1, end: 2 }]) {
    assert.equal(insertReference("=A10", selection, b5), null);
  }
  assert.equal(insertReference("=", caret(1), { ...a1, rowIndex: -1 }), null);
  assert.equal(insertReference("=", caret(1), a1, { ...a1, columnIndex: Infinity }), null);
});

test("inserting in the middle preserves spelling, whitespace and the suffix", () => {
  const draft = "=sum( ) + 1.20e-03";
  assert.deepEqual(insertReference(draft, caret(6), aa12), {
    draft: "=sum( AA12) + 1.20e-03", caret: 10, referenceSpan: { start: 6, end: 10 },
  });
  assert.equal(insertReference("=A1+*2", caret(4), b5).draft, "=A1+B5*2");
});

test("a selected range can be replaced, expanded in reverse and collapsed without appending", () => {
  const first = insertReference("=SUM(A1:A10,5)", { start: 5, end: 11 }, b5);
  assert.deepEqual(first, { draft: "=SUM(B5,5)", caret: 7, referenceSpan: { start: 5, end: 7 } });
  const drag = insertReference(first.draft, first.referenceSpan, b5, a1);
  assert.deepEqual(drag, { draft: "=SUM(A1:B5,5)", caret: 10, referenceSpan: { start: 5, end: 10 } });
  assert.deepEqual(insertReference(drag.draft, drag.referenceSpan, b5, b5), first);
});

test("editing either endpoint of a range inserts only the moving cell", () => {
  const draft = "=SUM($A$1 : ";
  const result = insertReference(draft, caret(draft.length), a1, b5);
  assert.equal(result.draft, "=SUM($A$1 : B5");
  assert.equal(insertReference(result.draft, result.referenceSpan, a1, aa12).draft, "=SUM($A$1 : AA12");
  assert.equal(insertReference("=SUM(A1:B5)", { start: 5, end: 7 }, a1, aa12).draft, "=SUM(AA12:B5)");
  assert.equal(insertReference("=A1::B5", caret(4), b5), null);
});
