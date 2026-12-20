import assert from "node:assert/strict";
import test from "node:test";
import { formulaError } from "../../errors.ts";
import { evaluateFormula } from "../../evaluator.ts";
import { resolveArgument } from "../../functions/arguments.ts";
import { parseFormula } from "../../parser.ts";

function argument(source, context) {
  return resolveArgument(parseFormula("=" + source), context, evaluateFormula);
}

test("referenced arguments preserve blanks, numeric text, booleans and errors before arithmetic", () => {
  const row = [null, "42", true, formulaError("#N/A")];
  const context = {
    bounds: { rowCount: 1, columnCount: row.length },
    resolveReference: ({ columnIndex }) => row[columnIndex],
  };
  for (const [index, address] of ["A1", "B1", "C1", "D1"].entries()) {
    assert.deepEqual(argument(address, context), { type: "reference", value: row[index] });
  }
  assert.deepEqual(argument("E1", context), { type: "reference", value: formulaError("#REF!") });
  assert.deepEqual(argument("A1+B1+C1", context), { type: "scalar", value: 43 });
});

test("scalar arguments use normal evaluation for literals, errors and nested calls", () => {
  const context = { bounds: { rowCount: 1, columnCount: 1 }, resolveReference: assert.fail };
  for (const [source, value] of [["10", 10], ["1/0", formulaError("#DIV/0!")], ["UNKNOWN()", formulaError("#NAME?")]]) {
    assert.deepEqual(argument(source, context), { type: "scalar", value });
  }
});

test("range arguments retain normalized bounds and read current values lazily on each traversal", () => {
  const cells = [[0, null, false], [0, "12", formulaError("#REF!")]];
  let reads = 0;
  const range = argument("$C2:B$1", {
    bounds: { rowCount: 2, columnCount: 3 },
    resolveReference: ({ rowIndex, columnIndex }) => {
      reads++;
      return cells[rowIndex][columnIndex];
    },
  });
  assert.equal(range.type, "range");
  assert.deepEqual(range.bounds, { firstRow: 0, lastRow: 1, firstColumn: 1, lastColumn: 2 });
  assert.equal(reads, 0);
  assert.deepEqual([...range.values], [null, false, "12", formulaError("#REF!")]);
  cells[0][1] = 5;
  assert.deepEqual([...range.values], [5, false, "12", formulaError("#REF!")]);
});

test("invalid rectangles produce a scalar reference error without reading any cells", () => {
  const context = { bounds: { rowCount: 2, columnCount: 2 }, resolveReference: assert.fail };
  assert.deepEqual(argument("A1:B3", context), { type: "scalar", value: formulaError("#REF!") });
});
