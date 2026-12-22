import assert from "node:assert/strict";
import test from "node:test";
import { subtractRange } from "../selection.ts";

const range = { firstRow: 1, lastRow: 3, firstColumn: 1, lastColumn: 3 };

test("fill strips cover every selected cell except the active cell exactly once", () => {
  for (let row = 1; row <= 3; row++) {
    for (let col = 1; col <= 3; col++) {
      const parts = subtractRange(range, {
        firstRow: row, lastRow: row, firstColumn: col, lastColumn: col,
      });
      assert.equal(parts.length, 2 + Number(row === 2) + Number(col === 2));
      const cells = [];
      for (const part of parts) {
        for (let r = part.firstRow; r <= part.lastRow; r++) {
          for (let c = part.firstColumn; c <= part.lastColumn; c++) cells.push(10 * r + c);
        }
      }
      assert.deepEqual(cells.sort(), [11, 12, 13, 21, 22, 23, 31, 32, 33].filter(n => n !== 10 * row + col));
    }
  }
});

test("moving a range marks only the departing and entering columns", () => {
  const moved = { ...range, firstColumn: 2, lastColumn: 4 };
  assert.deepEqual(subtractRange(range, moved), [{ ...range, lastColumn: 1 }]);
  assert.deepEqual(subtractRange(moved, range), [{ ...moved, firstColumn: 4 }]);
  assert.deepEqual(subtractRange(range, range), []);
  assert.deepEqual(subtractRange(range, { ...range, firstRow: 4, lastRow: 5 }), [range]);
});

test("a single selected cell needs no fill", () => {
  const cell = { ...range, lastRow: 1, lastColumn: 1 };
  assert.deepEqual(subtractRange(cell, cell), []);
});
