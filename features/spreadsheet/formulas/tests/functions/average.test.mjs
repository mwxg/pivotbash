import assert from "node:assert/strict";
import test from "node:test";
import { bookFromInputs } from "../../../tests/helpers.mjs";
import { updateCell } from "../../../workbook.ts";
import { formulaError } from "../../errors.ts";
import { evaluate } from "../helpers.mjs";

test("AVERAGE counts zero and skips blanks, booleans and referenced text", () => {
  const cells = [[0, -3, 6], [null, true, "12"]];
  assert.equal(evaluate("=average($C2:A$1,B2,C2)", cells), 1);
  assert.equal(evaluate("=AVERAGE(A1:C1,C1,C2*1)", cells), 4.2);
});

test("AVERAGE distinguishes missing arguments from a range with no numbers", () => {
  assert.deepEqual(evaluate("=AVERAGE()"), formulaError("#VALUE!"));
  assert.deepEqual(evaluate("=AVERAGE(A1:C1)", [[null, "text", false]]), formulaError("#DIV/0!"));
});

test("AVERAGE propagates range and expression errors", () => {
  const error = formulaError("#N/A");
  assert.deepEqual(evaluate("=AVERAGE(A1:B1,1/0)", [[2, error]]), error);
  assert.deepEqual(evaluate("=AVERAGE(1,1/0)"), formulaError("#DIV/0!"));
});

test("editing a source recalculates extrema, their average and downstream arithmetic", () => {
  const book = bookFromInputs(
    ["2", "=MIN(A1:A3)", "=AVERAGE(B1:B2)", "=C1*2"],
    ["4", "=MAX(A1:A3)", "", ""],
    ["8", "", "", ""],
  );
  const edited = updateCell(book, 0, 0, 0, 12);
  assert.deepEqual(book.sheets[0].cells[0].map(cell => cell.value), [2, 2, 5, 10]);
  assert.deepEqual(edited.sheets[0].cells[0].map(cell => cell.value), [12, 4, 8, 16]);
});
