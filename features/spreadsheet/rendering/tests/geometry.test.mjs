import assert from "node:assert/strict";
import test from "node:test";
import { measureLayers, rangeRectangle } from "../geometry.ts";
import { subtractRange } from "../selection.ts";

const origin = { left: -100, top: -50 };
const a = { left: -68.5, top: -25, right: 10, bottom: -1 };
const b = { left: 11, top: 0, right: 155.25, bottom: 24 };

test("twenty selection steps measure each distinct corner and table origin once per step", () => {
  let reads = 0;
  const measure = () => { reads++; return a; };
  const rows = Array.from({ length: 50 }, () => ({
    cells: Array.from({ length: 27 }, () => ({ firstElementChild: { getBoundingClientRect: measure } })),
  }));
  const table = { tBodies: [{ rows }], getBoundingClientRect: measure };
  const active = { firstRow: 0, lastRow: 0, firstColumn: 0, lastColumn: 0 };
  for (const axis of ["lastRow", "lastColumn"]) {
    for (const contract of [false, true]) {
      const bounds = contract ? { ...active, lastRow: 49, lastColumn: 25 } : { ...active };
      reads = 0;
      for (let step = 0; step < 20; step++) {
        bounds[axis] += contract ? -1 : 1;
        const layers = [...subtractRange(bounds, active), bounds].map(bounds => ({ bounds }));
        measureLayers(table, layers);
      }
      assert.equal(reads, contract ? 120 : 79);
    }
  }
});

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
  const boxes = measureLayers(table, [
    { bounds: { ...bounds, lastRow: 1 } },
    { bounds },
    { bounds: { ...bounds, lastColumn: 1 } },
  ]);
  assert.deepEqual(boxes, [null, { x: 31.5, y: 25, width: 78.5, height: 24 }, null]);
  assert.equal(reads, 1);
});

test("overlays share measurements for one pass and follow subsequent column resizing", () => {
  let reads = 0;
  const end = { ...b };
  const cell = rect => ({ firstElementChild: { getBoundingClientRect() { reads++; return { ...rect }; } } });
  const rows = [{ cells: [{}, cell(a)] }, { cells: [{}, {}, cell(end)] }];
  const table = { tBodies: [{ rows }], getBoundingClientRect() { reads++; return origin; } };
  const bounds = { firstRow: 0, lastRow: 1, firstColumn: 0, lastColumn: 1 };
  const layers = [{ bounds }, { bounds: { ...bounds } }, { bounds: { ...bounds, firstRow: 1, firstColumn: 1 } }];
  assert.deepEqual(measureLayers(table, layers).map(box => box.width), [223.75, 223.75, 144.25]);
  assert.equal(reads, 3);
  end.right += 10;
  assert.deepEqual(measureLayers(table, layers).map(box => box.width), [233.75, 233.75, 154.25]);
  assert.equal(reads, 6);
});
