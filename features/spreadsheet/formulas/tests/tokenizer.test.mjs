import assert from "node:assert/strict";
import test from "node:test";
import { tokenizeFormula } from "../tokenizer.ts";
import { FormulaSyntaxError } from "../types.ts";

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

test("invalid tokens report their zero-based source position", () => {
  for (const [input, position] of [["1", 0], ["=A0", 1], ["=1 + $$B2", 5], ["=1&2", 2], ["=1e999", 1]]) {
    assert.throws(() => tokenizeFormula(input),
      error => error instanceof FormulaSyntaxError && error.position === position, input);
  }
});
