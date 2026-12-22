import assert from "node:assert/strict";
import test from "node:test";
import { measureRange, rangeRectangle } from "../geometry.ts";

const origin = { left: -100, top: -50 };
const a = { left: -68.5, top: -25, right: 10, bottom: -1 };
const b = { left: 11, top: 0, right: 155.25, bottom: 24 };

test("fractional range coordinates survive reversed endpoints and scrolling", () => {
  const expected = { x: 31.5, y: 25, width: 223.75, height: 49 };
  assert.deepEqual(rangeRectangle(a, b, origin), expected);
  assert.deepEqual(rangeRectangle(b, a, origin), expected);
  const shift = r => ({ left: r.left + 30, right: r.right + 30, top: r.top, bottom: r.bottom });
  assert.deepEqual(rangeRectangle(shift(a), shift(b), { left: -70, top: -50 }), expected);
});

test("single cell skips the header and measures its inner box only once", () => {
  let reads = 0;
  const box = { getBoundingClientRect() { reads++; return a; } };
  const rows = [{ cells: [{}, { firstElementChild: box }] }];
  const table = { tBodies: [{ rows }], getBoundingClientRect: () => origin };
  const bounds = { firstRow: 0, lastRow: 0, firstColumn: 0, lastColumn: 0 };
  assert.deepEqual(measureRange(table, bounds), { x: 31.5, y: 25, width: 78.5, height: 24 });
  assert.equal(reads, 1);
  assert.equal(measureRange(table, { ...bounds, lastRow: 1 }), null);
  assert.equal(measureRange(table, { ...bounds, lastColumn: 1 }), null);
});
