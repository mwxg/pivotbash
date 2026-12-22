import assert from "node:assert/strict";
import test from "node:test";
import { formulaError } from "../errors.ts";
import { evaluate } from "./helpers.mjs";

test("comparison operators return Booleans for smaller, equal and larger operands", () => {
  for (const [operator, results] of [
    ["=", [false, true, false]], ["<>", [true, false, true]],
    ["<", [true, false, false]], [">", [false, false, true]],
    ["<=", [true, true, false]], [">=", [false, true, true]],
  ]) {
    assert.deepEqual([1, 2, 3].map(n => evaluate(`=${n}${operator}2`)), results, operator);
  }
});

test("text ignores case, keeps spaces and compares separately from numbers and Booleans", () => {
  for (const source of ['="Apple"="APPLE"', '="abc"<"Bed"', '="x "<>"x"', '="2">100',
    '="1"<>1', '=FALSE>"z"', '=false<True', '=TRUE<>1', '="a""b"=A1']) {
    assert.equal(evaluate(source, [['a"b']]), true, source);
  }
});

test("blank references adapt to the opposite operand on either side", () => {
  for (const other of ["B1", "0", '""', "FALSE"]) {
    assert.equal(evaluate(`=A1=${other}`, [[null, null]]), true);
    assert.equal(evaluate(`=${other}=A1`, [[null, null]]), true);
  }
  assert.equal(evaluate('=A1="0"', [[null]]), false);
  assert.equal(evaluate("=A1<TRUE", [[null]]), true);
  assert.equal(evaluate("=A1=0", [[""]]), false);
});

test("comparisons propagate the first error and reject scalar ranges", () => {
  for (const [source, code] of [["=1/0<#REF!", "#DIV/0!"], ["=1=A2", "#REF!"],
    ["=A1<>0", "#N/A"], ["=1<A1:B2", "#VALUE!"], ['="abc"+1=1/0', "#VALUE!"]]) {
    assert.deepEqual(evaluate(source, [[formulaError("#N/A")]]), formulaError(code), source);
  }
});

test("arithmetic consumes comparison results and chains compare left to right", () => {
  assert.equal(evaluate("=1+2*3=7"), true);
  assert.equal(evaluate("=(3>2)+(1>2)"), 1);
  assert.equal(evaluate("=-(1=1)"), -1);
  assert.equal(evaluate("=1<2<3"), false);
  assert.equal(evaluate("=1<2=TRUE"), true);
  assert.equal(evaluate("=TRUE" + "=TRUE".repeat(5000)), true);
});
