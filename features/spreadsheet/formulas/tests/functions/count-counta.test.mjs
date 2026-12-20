import assert from "node:assert/strict";
import test from "node:test";
import { bookFromInputs } from "../../../tests/helpers.mjs";
import { updateCell } from "../../../workbook.ts";
import { formulaError } from "../../errors.ts";
import { evaluate } from "../helpers.mjs";

test("COUNT counts only numbers and COUNTA excludes only blank cells", () => {
  const cells = [[0, -2.5, null, "42", "text"], [true, false, "", formulaError("#N/A"), 3]];
  assert.equal(evaluate("=count($E$2:A1)", cells), 3);
  assert.equal(evaluate("=counta(A1:E2)", cells), 9);
  assert.equal(evaluate("=COUNT(D1,A2,B2,C2,D2)", cells), 0);
  assert.equal(evaluate("=COUNTA(C1,B2,C2,D2)", cells), 3);
});

test("both counters include repeated positions, arithmetic and nested numeric results", () => {
  const cells = [[1, 0, "3"]];
  assert.equal(evaluate("=COUNT(A1:B1,B1:C1,C1*1,SUM(A1:C1))", cells), 5);
  assert.equal(evaluate("=COUNTA(A1:B1,B1:C1,COUNT(C1),0)", cells), 6);
});

test("errors do not stop counting later arguments", () => {
  assert.equal(evaluate("=COUNT(1/0,2,#N/A,3)"), 2);
  assert.equal(evaluate("=COUNTA(1/0,2,#N/A,3)"), 4);
});

test("both counters distinguish empty cells from invalid argument counts", () => {
  for (const name of ["COUNT", "COUNTA"]) {
    assert.equal(evaluate(`=${name}(A1:B1)`, [[null, null]]), 0);
    assert.deepEqual(evaluate(`=${name}()`), formulaError("#VALUE!"));
    assert.deepEqual(evaluate(`=${name}(${Array(256).fill(1).join(",")})`), formulaError("#VALUE!"));
  }
});

test("counts refresh when a blank becomes text and a formula recovers from an error", () => {
  const book = bookFromInputs(["0", "=1/A1", "", "=COUNT(A1:C1)", "=COUNTA(A1:C1)"]);
  const filled = updateCell(book, 0, 0, 2, "text");
  const fixed = updateCell(filled, 0, 0, 0, 2);
  const counts = workbook => workbook.sheets[0].cells[0].slice(3).map(cell => cell.value);
  assert.deepEqual(counts(book), [1, 2]);
  assert.deepEqual(counts(filled), [1, 3]);
  assert.deepEqual(counts(fixed), [2, 3]);
});
