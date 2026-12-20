import assert from "node:assert/strict";
import test from "node:test";
import { formulaError } from "../errors.ts";
import { evaluateFormula } from "../evaluator.ts";
import { parseFormula } from "../parser.ts";

function evaluate(source, cells = []) {
  return evaluateFormula(parseFormula(source), {
    bounds: { rowCount: cells.length, columnCount: cells[0]?.length ?? 0 },
    resolveReference: ({ rowIndex, columnIndex }) => cells[rowIndex]?.[columnIndex],
  });
}

test("unimplemented functions and scalar ranges propagate structured errors through arithmetic", () => {
  for (const source of ["=UNKNOWN(A1:B2)", "=-UNKNOWN(1)*2", "=1+PI()"]) {
    assert.deepEqual(evaluate(source), formulaError("#NAME?"));
  }
  for (const source of ["=A1:B2", "=A1:B2*2", "=1+A1:B2"]) {
    assert.deepEqual(evaluate(source), formulaError("#VALUE!"));
  }
});

test("arithmetic follows the parsed operator order", () => {
  for (const [source, expected] of [
    ["=2+3*4", 14], ["=(2+3)*4", 20], ["=10-4", 6], ["=10/4", 2.5],
    ["=-2^2", 4], ["=2^3^2", 64], ["=2^-3", 0.125], ["=+50%", 0.5],
    ["=-(2+3)%", -0.05], ["=1e2*10%", 10], ["=-0", 0],
  ]) assert.equal(evaluate(source), expected, source);
});

test("references resolve by position regardless of case or locks", () => {
  const data = [[10, 20], [3, 4]];
  assert.equal(evaluate("=a1+B1", data), 30);
  assert.equal(evaluate("=$A$1*B1", data), 200);
  assert.equal(evaluate("=$a2+b$2", data), 7);
  assert.equal(evaluate("=A1/B1", data), 0.5);
});

test("direct references preserve text and boolean values", () => {
  for (const value of ["Apple", "42", true, false, "#REF!"]) {
    assert.equal(evaluate("=A1", [[value]]), value);
  }
});

test("arithmetic converts blanks, booleans and decimal text", () => {
  assert.equal(evaluate("=A1", [[null]]), 0);
  assert.equal(evaluate("=A1+B1-C1", [[null, true, false]]), 1);
  assert.equal(evaluate("=-A1*B1", [[" 1.5e2 ", "2"]]), -300);
  for (const text of ["Apple", "", "0x10", "#REF!"]) {
    assert.deepEqual(evaluate("=1+A1", [[text]]), formulaError("#VALUE!"));
  }
});

test("missing coordinates differ from blank cells", () => {
  assert.deepEqual(evaluate("=A2", [[null]]), formulaError("#REF!"));
  assert.deepEqual(evaluate("=1+B1", [[null]]), formulaError("#REF!"));
  assert.deepEqual(evaluate("=1/A1", [[null]]), formulaError("#DIV/0!"));
});

test("zero divisors, invalid powers and overflow return structured errors", () => {
  for (const source of ["=1/0", "=2/(1-1)", "=0^-1"]) {
    assert.deepEqual(evaluate(source), formulaError("#DIV/0!"));
  }
  for (const source of ["=0^0", "=(-2)^0.5", "=1e308*10", "=10^999"]) {
    assert.deepEqual(evaluate(source), formulaError("#NUM!"));
  }
});

test("errors propagate through references and nested expressions in left-to-right order", () => {
  const error = formulaError("#CIRC!");
  for (const source of ["=A1", "=-A1%", "=2*(1+A1)", "=A1+1/0"]) {
    assert.deepEqual(evaluate(source, [[error]]), error);
  }
  assert.deepEqual(evaluate("=1/0+A1", [[error]]), formulaError("#DIV/0!"));
});

test("long addition chains evaluate without recursive stack overflow", () => {
  assert.equal(evaluate("=" + Array(10000).fill("1").join("+")), 10000);
});
