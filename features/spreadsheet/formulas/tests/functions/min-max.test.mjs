import assert from "node:assert/strict";
import test from "node:test";
import { formulaError } from "../../errors.ts";
import { evaluate } from "../helpers.mjs";

test("MIN and MAX ignore nonnumeric references without introducing a zero", () => {
  const cells = [[3, 5, null, false], [-8, -2, "-100", "text"]];
  assert.equal(evaluate("=MIN(A1:D1,C2)", cells), 3);
  assert.equal(evaluate("=MAX(A2:D2,D1)", cells), -2);
  assert.equal(evaluate("=MIN(A1:B1,0)", cells), 0);
  assert.equal(evaluate("=MAX(A2:B2,0)", cells), 0);
});

test("MIN and MAX combine ranges, nested functions and arithmetic", () => {
  const cells = [[1, 2], [3, 4]];
  assert.equal(evaluate("=min($B2:A$1,MAX(-2,-1),5)*2", cells), -2);
  assert.equal(evaluate("=max(A1:B2,AVERAGE(4,7),SUM(A1:B1))", cells), 5.5);
});

test("MIN and MAX return zero for no numeric cells and preserve structured errors", () => {
  for (const name of ["MIN", "MAX"]) {
    assert.equal(evaluate(`=${name}(A1:C1)`, [[null, true, "42"]]), 0);
    assert.deepEqual(evaluate(`=${name}()`), formulaError("#VALUE!"));
    assert.deepEqual(evaluate(`=${name}(A1:B1)`, [[1]]), formulaError("#REF!"));
    const error = formulaError("#DIV/0!");
    assert.deepEqual(evaluate(`=${name}(A1:B1)`, [[1, error]]), error);
  }
});
