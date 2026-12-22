import assert from "node:assert/strict";
import test from "node:test";
import { displayCellValue, updateCell } from "../workbook.ts";
import { fillCells } from "../fill.ts";
import { bookFromInputs } from "./helpers.mjs";
import { canInsertReference } from "../editing/reference-insertion.ts";
import { lockDraftReference } from "../editing/reference-locking.ts";
import { referenceSpans } from "../editing/reference-highlighting.ts";
import { functionQuery } from "../editing/function-autocomplete.ts";

test("comparisons distinguish blank cells, empty text, numeric text and zero after edits", () => {
  const book = bookFromInputs(["", '=A1=""', "=A1=0", "=A1=FALSE", '=A1="0"']);
  const results = book => book.sheets[0].cells[0].slice(1).map(c => c.value);
  assert.deepEqual(results(book), [true, true, true, false]);
  assert.deepEqual(results(updateCell(book, 0, 0, 0, '=""')), [true, false, false, false]);
  assert.deepEqual(results(updateCell(book, 0, 0, 0, "0")), [false, false, false, true]);
  assert.deepEqual(results(updateCell(book, 0, 0, 0, 0)), [false, true, false, false]);
});

test("comparison cycles and their dependents recover when the cycle is broken", () => {
  const book = bookFromInputs(["=B1=TRUE", "=A1<>FALSE", "=A1=B1"]);
  assert.deepEqual(book.sheets[0].cells[0].map(displayCellValue), ["#CIRC!", "#CIRC!", "#CIRC!"]);
  const result = updateCell(book, 0, 0, 1, "=1<2");
  assert.deepEqual(result.sheets[0].cells[0].map(c => c.value), [true, true, true]);
});

test("comparison results recalculate through function ranges and dependent expressions", () => {
  const book = bookFromInputs(["2", "=SUM(A1:A2)>=5", "=B1*10"], ["3", "=B1=FALSE", ""]);
  const [b1, c1] = book.sheets[0].cells[0].slice(1);
  assert.equal(b1.value, true);
  assert.equal(displayCellValue(b1), "TRUE");
  assert.equal(c1.value, 10);
  const rows = updateCell(book, 0, 1, 0, 1).sheets[0].cells;
  assert.equal(displayCellValue(rows[0][1]), "FALSE");
  assert.equal(rows[0][2].value, 0);
  assert.equal(rows[1][1].value, true);
});

test("fill translates comparison references while preserving locks and quoted addresses", () => {
  const book = bookFromInputs(["A1", '=a1="A1"', "=A1<>$A$1"], ["A2", "", ""]);
  const result = fillCells(book, 0, { firstRow: 0, lastRow: 1, firstColumn: 1, lastColumn: 2 }, "down");
  const [first, second] = result.sheets[0].cells;
  assert.deepEqual(first.map(c => c.value), ["A1", true, false]);
  assert.deepEqual(second.map(c => c.formula), [null, '=A2="A1"', "=A2<>$A$1"]);
  assert.deepEqual(second.map(c => c.value), ["A2", false, true]);
});

test("pointing and autocomplete recognize comparison operands without splitting operators", () => {
  for (const op of ["=", "<>", "<", ">", "<=", ">="]) {
    const draft = "=A1" + op;
    assert.ok(canInsertReference(draft, { start: draft.length, end: draft.length }));
    assert.ok(canInsertReference(draft + "B1", { start: 1, end: 3 }));
    if (op.length === 2) assert.equal(canInsertReference(draft, { start: 4, end: 4 }), false);
    const caret = draft.length + 2;
    assert.equal(functionQuery(draft + "su", { start: caret, end: caret }).prefix, "su");
  }
});

test("F4 and highlighting ignore addresses in quoted comparison text", () => {
  const draft = '=A1<>"B2"';
  assert.equal(lockDraftReference(draft, { start: 2, end: 2 }).draft, '=$A$1<>"B2"');
  assert.equal(lockDraftReference(draft, { start: 7, end: 7 }), null);
  assert.deepEqual(referenceSpans(draft).map(s => draft.slice(s.start, s.end)), ["A1"]);
});
