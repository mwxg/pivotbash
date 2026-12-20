import assert from "node:assert/strict";
import test from "node:test";
import { parseRange } from "../ranges.ts";

test("a single address covers exactly one cell", () => {
  const bounds = { firstRow: 2, lastRow: 2, firstColumn: 1, lastColumn: 1 };
  assert.deepEqual(parseRange("B3"), bounds);
  assert.deepEqual(parseRange("b3:B3"), bounds);
});

test("explicit single-column and single-row ranges include both endpoints", () => {
  assert.deepEqual(parseRange("A1:A50"), { firstRow: 0, lastRow: 49, firstColumn: 0, lastColumn: 0 });
  assert.deepEqual(parseRange("A1:Z1"), { firstRow: 0, lastRow: 0, firstColumn: 0, lastColumn: 25 });
});

test("rectangles normalize both axes independently and support mixed case beyond Z", () => {
  for (const address of ["aa10:AB20", "AB20:AA10", "Ab10:aA20", "AA20:AB10"]) {
    assert.deepEqual(parseRange(address), { firstRow: 9, lastRow: 19, firstColumn: 26, lastColumn: 27 });
  }
});

test("rejects locks, whole rows or columns, sheet names and multiple ranges", () => {
  for (const address of ["$A1", "A$1", "$A$1:B5", "A1:B$5", "A:A", "1:5", "Sheet2!A1", "A1,B2"]) {
    assert.equal(parseRange(address), null, address);
  }
});

test("rejects missing, malformed and unsafe endpoints", () => {
  for (const address of ["", ":", "A1:", ":B5", "A1::B2", "A1:B2:C3", "A0", "A1:B01",
    "A1: B5", "=A1", "A1:B9007199254740992"]) {
    assert.equal(parseRange(address), null, address);
  }
});
