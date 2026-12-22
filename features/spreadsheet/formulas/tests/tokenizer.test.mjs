import assert from "node:assert/strict";
import test from "node:test";
import { tokenizeFormula } from "../tokenizer.ts";
import { FormulaSyntaxError } from "../types.ts";

test("comparison tokens preserve offsets and consume the longest operator", () => {
  for (const symbol of ["=", "<>", "<", ">", "<=", ">="]) {
    const tokens = tokenizeFormula(`=A1 ${symbol} B2`);
    assert.equal(tokens.length, 3);
    assert.deepEqual(tokens[1], { type: "symbol", symbol, start: 4, end: 4 + symbol.length });
  }
});

test("tokens preserve source offsets and reference locks across whitespace", () => {
  assert.deepEqual(tokenizeFormula("= $ab4 + 5%"), [
    { type: "reference", start: 2, end: 6, reference: {
      columnIndex: 27, rowIndex: 3, absoluteColumn: true, absoluteRow: false,
    } },
    { type: "symbol", symbol: "+", start: 7, end: 8 },
    { type: "number", value: 5, start: 9, end: 10 },
    { type: "symbol", symbol: "%", start: 10, end: 11 },
  ]);
});

test("decimal and scientific literals are distinct from E-column references", () => {
  const tokens = tokenizeFormula("=.5 + 2. + 1e-3 + 4E+2 + e3");
  assert.deepEqual(tokens.filter(t => t.type === "number").map(t => t.value), [0.5, 2, 0.001, 400]);
  assert.equal(tokens.at(-1).reference.columnIndex, 4);
});

test("function and separator offsets exclude whitespace and preserve independent locks", () => {
  assert.deepEqual(tokenizeFormula("=sum ($a1:b$2,5)"), [
    { type: "identifier", name: "SUM", start: 1, end: 4 },
    { type: "symbol", symbol: "(", start: 5, end: 6 },
    { type: "reference", start: 6, end: 9, reference: {
      columnIndex: 0, rowIndex: 0, absoluteColumn: true, absoluteRow: false,
    } },
    { type: "symbol", symbol: ":", start: 9, end: 10 },
    { type: "reference", start: 10, end: 13, reference: {
      columnIndex: 1, rowIndex: 1, absoluteColumn: false, absoluteRow: true,
    } },
    { type: "symbol", symbol: ",", start: 13, end: 14 },
    { type: "number", value: 5, start: 14, end: 15 },
    { type: "symbol", symbol: ")", start: 15, end: 16 },
  ]);
});

test("call context distinguishes identifiers from addresses without a function registry", () => {
  const tokens = tokenizeFormula("=log10(log10)+stdev.s(a1)+unknown_fn()");
  assert.equal(tokens[2].type, "reference");
  assert.deepEqual(tokens.filter(t => t.type === "identifier").map(t => t.name),
    ["LOG10", "STDEV.S", "UNKNOWN_FN"]);
});

test("invalid tokens report their zero-based source position", () => {
  for (const [input, position] of [["1", 0], ["=A0", 1], ["=1 + $$B2", 5], ["=1&2", 2], ["=1e999", 1]]) {
    assert.throws(() => tokenizeFormula(input),
      error => error instanceof FormulaSyntaxError && error.position === position, input);
  }
});
