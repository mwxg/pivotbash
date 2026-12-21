import assert from "node:assert/strict";
import test from "node:test";
import { autocompletePosition } from "../autocomplete-position.ts";

const viewport = { width: 500, height: 300 };
const menu = { width: 280, height: 100 };
const anchor = { left: 60, right: 130, top: 80, bottom: 105 };
const sheet = { left: 90, right: 410, top: 70, bottom: 270 };

test("formula bar opens below and the bottom-right editor opens above, shifted left", () => {
  assert.deepEqual(autocompletePosition(anchor, viewport, menu), { left: 60, top: 109, maxHeight: 187 });
  const corner = { left: 380, right: 450, top: 240, bottom: 265 };
  assert.deepEqual(autocompletePosition(corner, viewport, menu, sheet), { left: 216, top: 136, maxHeight: 232 });
});

test("constrain height on short screens and align to the visible part of the editor", () => {
  assert.deepEqual(autocompletePosition(anchor, { width: 500, height: 160 }, menu, sheet),
    { left: 90, top: 4, maxHeight: 72 });
});

test("hide suggestions when the editor scrolls behind headers or out of the viewport", () => {
  for (const edge of [{ right: 90 }, { left: 410, right: 480 }, { top: 45, bottom: 70 }, { top: 270, bottom: 295 }]) {
    assert.equal(autocompletePosition({ ...anchor, ...edge }, viewport, menu, sheet), null);
  }
  assert.equal(autocompletePosition({ ...anchor, top: 310, bottom: 335 }, viewport, menu), null);
});
