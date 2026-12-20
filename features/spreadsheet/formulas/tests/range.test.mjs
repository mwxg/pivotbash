import assert from "node:assert/strict";
import test from "node:test";
import { cellAddress } from "../../cell.ts";
import { formulaError } from "../errors.ts";
import { parseFormula } from "../parser.ts";
import { rangeValues, resolveRange } from "../range.ts";

const sheet = { rowCount: 3, columnCount: 3 };

function positions(address) {
  return resolveRange(parseFormula("=" + address), sheet);
}

test("single cells, rows and columns include both endpoints at the sheet edges", () => {
  for (const [address, expected] of [
    ["C3:C3", ["C3"]],
    ["A3:C3", ["A3", "B3", "C3"]],
    ["C1:C3", ["C1", "C2", "C3"]],
  ]) {
    assert.deepEqual(Array.from(positions(address), p => cellAddress(p.rowIndex, p.columnIndex)), expected);
  }
});

test("reversed and locked rectangles traverse in row-major order", () => {
  for (const address of ["A1:C2", "$C$2:$A$1", "$A2:C$1", "C1:A2"]) {
    assert.deepEqual(Array.from(positions(address), p => cellAddress(p.rowIndex, p.columnIndex)),
      ["A1", "B1", "C1", "A2", "B2", "C2"]);
  }
});

test("out-of-bounds ranges return #REF! before yielding any positions", () => {
  for (const address of ["A1:D1", "A4:A1", "D4:E5", "A1:A999999999"]) {
    assert.deepEqual(positions(address), formulaError("#REF!"), address);
  }
});

test("value lookup is lazy and preserves raw values and structured errors", () => {
  const error = formulaError("#DIV/0!");
  const cells = [[null, 0, "42"], [false, true, error]];
  let reads = 0;
  const values = rangeValues(positions("A1:C2"), ({ rowIndex, columnIndex }) => {
    reads++;
    return cells[rowIndex][columnIndex];
  });
  assert.equal(reads, 0);
  assert.equal(values.next().value, null);
  assert.equal(reads, 1);
  assert.deepEqual([...values], [0, "42", false, true, error]);
  assert.equal(reads, 6);
});

test("a missing address yields a reference error distinct from a blank", () => {
  assert.deepEqual([...rangeValues(positions("A1:B1"), p => p.columnIndex ? undefined : null)],
    [null, formulaError("#REF!")]);
});
