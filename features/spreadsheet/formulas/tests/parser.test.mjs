import assert from "node:assert/strict";
import test from "node:test";
import { parseFormula } from "../parser.ts";
import { formatReference } from "../references.ts";
import { FormulaSyntaxError } from "../types.ts";

// Compact prefix notation makes the grouping in each tree explicit.
function tree(node) {
  switch (node.type) {
    case "error": return node.code;
    case "range": return [":", formatReference(node.start), formatReference(node.end)];
    case "function": return [node.name, ...node.arguments.map(tree)];
    case "literal":
    case "number": return node.value;
    case "reference": return formatReference(node.reference);
    case "unary": return [node.operator, tree(node.operand)];
    case "binary": return [node.operator, tree(node.left), tree(node.right)];
  }
}

test("comparisons follow arithmetic and group left to right inside expressions", () => {
  assert.deepEqual(tree(parseFormula("=1+2<=3*4<>FALSE")), ["<>", ["<=", ["+", 1, 2], ["*", 3, 4]], false]);
  assert.deepEqual(tree(parseFormula("=SUM((A1>0)*2,B1=TRUE)")), ["SUM", ["*", [">", "A1", 0], 2], ["=", "B1", true]]);
  assert.deepEqual(tree(parseFormula('=A1="a""b"')), ["=", "A1", 'a"b']);
  for (const source of ["==1", "=1==2", "=1=>2", "=1><2", "=1< =2", "=A1<>", '=A1="open']) {
    assert.throws(() => parseFormula(source), FormulaSyntaxError, source);
  }
});

test("parentheses override arithmetic precedence", () => {
  assert.deepEqual(tree(parseFormula("=2+3*4^5")), ["+", 2, ["*", 3, ["^", 4, 5]]]);
  assert.deepEqual(tree(parseFormula("=(2+3)*4")), ["*", ["+", 2, 3], 4]);
});

test("operators with equal precedence associate to the left", () => {
  assert.deepEqual(tree(parseFormula("=8/4*2")), ["*", ["/", 8, 4], 2]);
  assert.deepEqual(tree(parseFormula("=2^3^2")), ["^", ["^", 2, 3], 2]);
  assert.deepEqual(tree(parseFormula("=8-4+2")), ["+", ["-", 8, 4], 2]);
});

test("prefix signs bind before percent and exponentiation", () => {
  assert.deepEqual(tree(parseFormula("=-2^2")), ["^", ["-", 2], 2]);
  assert.deepEqual(tree(parseFormula("=-50%^+2")), ["^", ["%", ["-", 50]], ["+", 2]]);
  assert.deepEqual(tree(parseFormula("=2^-3")), ["^", 2, ["-", 3]]);
  assert.deepEqual(tree(parseFormula("=(1+2)%")), ["%", ["+", 1, 2]]);
});

test("mixed references retain both locks regardless of case", () => {
  assert.deepEqual(tree(parseFormula("= a1 + $b2 * (c$3 - $d$4) ")),
    ["+", "A1", ["*", "$B2", ["-", "C$3", "$D$4"]]]);
});

test("missing operands, unmatched groups and trailing tokens fail at the offending offset", () => {
  for (const [input, position] of [
    ["=", 1], ["=()", 2], ["=1+", 3], ["=(1", 3], ["=2)", 2], ["=1 2", 3],
    ["=2(3)", 2], ["=1..2", 3], ["=A1 B2", 4], ["=1*/2", 3], ["=%2", 1],
  ]) {
    assert.throws(() => parseFormula(input),
      error => error instanceof FormulaSyntaxError && error.position === position, input);
  }
});

test("ranges preserve written endpoint order and independent locks", () => {
  assert.deepEqual(tree(parseFormula("=$b10 : a$1")), [":", "$B10", "A$1"]);
  assert.deepEqual(tree(parseFormula("=A1:A1")), [":", "A1", "A1"]);
});

test("nested calls accept complete expressions, ranges, errors and empty argument lists", () => {
  assert.deepEqual(tree(parseFormula("=1+average(sum($a$1:A5, B1*2),sum(C1:D5),#REF!,pi())*3")),
    ["+", 1, ["*", ["AVERAGE", ["SUM", [":", "$A$1", "A5"], ["*", "B1", 2]],
      ["SUM", [":", "C1", "D5"]], "#REF!", ["PI"]], 3]]);
  assert.deepEqual(tree(parseFormula("=-unknown(A1)%^2")), ["^", ["%", ["-", ["UNKNOWN", "A1"]]], 2]);
});

test("malformed calls and ranges report the first invalid offset", () => {
  for (const [source, position] of [
    ["=SUM(", 5], ["=SUM(A1", 7], ["=SUM(A1,)", 8], ["=SUM(,A1)", 5],
    ["=SUM(A1,,B1)", 8], ["=SUM(A1 B1)", 8], ["=A1,B1", 3], ["=SUM(A1))", 8],
    ["=SUM(:B1)", 5], ["=SUM(A1:)", 8], ["=A1:", 4], ["=A1:5", 4], ["=A1:B2:C3", 6],
  ]) {
    assert.throws(() => parseFormula(source),
      error => error instanceof FormulaSyntaxError && error.position === position, source);
  }
});

test("excessive nesting produces a controlled syntax error", () => {
  assert.throws(() => parseFormula("=" + "SUM(".repeat(5000) + "1" + ")".repeat(5000)), FormulaSyntaxError);
  assert.throws(() => parseFormula("=" + "(".repeat(5000) + "1" + ")".repeat(5000)), FormulaSyntaxError);
});
