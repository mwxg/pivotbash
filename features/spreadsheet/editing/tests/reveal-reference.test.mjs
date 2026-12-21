import assert from "node:assert/strict";
import test from "node:test";
import { revealReference } from "../reveal-reference.ts";

function reveal(target) {
  const viewport = {
    getBoundingClientRect: () => ({ left: 100, top: 50 }),
    clientWidth: 300, clientHeight: 200, scrollLeft: 100, scrollTop: 100,
  };
  const corner = { getBoundingClientRect: () => ({ right: 140, bottom: 75 }) };
  const cell = { getBoundingClientRect: () => target };
  const table = {
    parentElement: viewport,
    tHead: { rows: [{ cells: [corner] }] },
    tBodies: [{ rows: [{}, { cells: [{}, {}, cell] }] }],
  };
  revealReference(table, { rowIndex: 1, columnIndex: 1 });
  return [viewport.scrollLeft, viewport.scrollTop];
}

test("scroll only far enough to reveal the endpoint beyond the bottom and right edges", () => {
  assert.deepEqual(reveal({ left: 350, right: 430, top: 240, bottom: 265 }), [130, 115]);
});

test("reveal an endpoint behind sticky headers without moving a visible axis", () => {
  assert.deepEqual(reveal({ left: 110, right: 190, top: 65, bottom: 90 }), [70, 90]);
  assert.deepEqual(reveal({ left: 140, right: 220, top: 65, bottom: 90 }), [100, 90]);
});

test("visible cells and wide cells spanning the viewport do not cause scroll jumps", () => {
  assert.deepEqual(reveal({ left: 320, right: 400, top: 225, bottom: 250 }), [100, 100]);
  assert.deepEqual(reveal({ left: 110, right: 500, top: 75, bottom: 100 }), [100, 100]);
});
