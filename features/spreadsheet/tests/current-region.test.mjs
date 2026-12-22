import assert from "node:assert/strict";
import test from "node:test";
import { currentRegion, isRegionShortcut, selectAllTarget } from "../navigation.ts";
import { cellBounds } from "../ranges.ts";
import { bookFromInputs } from "./helpers.mjs";

const cell = (rowIndex, columnIndex) => ({ rowIndex, columnIndex });
const sheet = (...rows) => bookFromInputs(...rows).sheets[0];

test("region shortcut accepts shifted 8 and Ctrl+asterisk including the number pad", () => {
  const event = { ctrlKey: true, shiftKey: true, key: "*", code: "Digit8" };
  assert.ok(isRegionShortcut(event));
  assert.ok(isRegionShortcut({ ...event, key: "8", code: "" }));
  assert.ok(isRegionShortcut({ ...event, key: "(", code: "Digit8" }));
  assert.ok(isRegionShortcut({ ...event, shiftKey: false, code: "NumpadMultiply" }));
});

test("plain 8, other shortcuts and AltGr do not select a region", () => {
  const event = { ctrlKey: true, shiftKey: true, key: "*", code: "Digit8" };
  assert.equal(isRegionShortcut({ ...event, key: "8", shiftKey: false }), false);
  assert.equal(isRegionShortcut({ ...event, ctrlKey: false }), false);
  assert.equal(isRegionShortcut({ ...event, altKey: true }), false);
  assert.equal(isRegionShortcut({ ...event, metaKey: true }), false);
  assert.equal(isRegionShortcut({ ...event, key: "ArrowRight", code: "ArrowRight" }), false);
});

test("Ctrl+A selects the region, then the worksheet, and stays there", () => {
  const grid = sheet(["1", "2", ""], ["3", "4", ""], ["", "", ""]);
  const active = cell(1, 1);
  const region = selectAllTarget(grid, active, cellBounds(active, active));
  assert.deepEqual(region, cellBounds(cell(0, 0), active));
  assert.equal(selectAllTarget(grid, active, region), "sheet");
  assert.equal(selectAllTarget(grid, active, cellBounds(cell(0, 0), cell(2, 2))), "sheet");
});

test("Ctrl+A uses coverage even for reversed, partial and oversized manual selections", () => {
  const grid = sheet(["", "1", "2", ""], ["", "3", "4", ""]);
  const active = cell(0, 1);
  const region = cellBounds(active, cell(1, 2));
  assert.equal(selectAllTarget(grid, active, cellBounds(cell(1, 2), active)), "sheet");
  assert.equal(selectAllTarget(grid, active, cellBounds(cell(1, 3), active)), "sheet");
  assert.deepEqual(selectAllTarget(grid, active, cellBounds(cell(0, 0), cell(0, 3))), region);
});

test("Ctrl+A selects the worksheet on isolated blanks and already selected singletons", () => {
  const grid = sheet(["1", "", ""]);
  for (const active of [cell(0, 0), cell(0, 2)]) {
    assert.equal(selectAllTarget(grid, active, cellBounds(active, active)), "sheet");
  }
});

test("blank rows and columns separate regions even with unrelated data elsewhere", () => {
  const grid = sheet(
    ["1", "2", "", "3"],
    ["4", "5", "", "6"],
    ["", "", "", "7"],
    ["8", "9", "", ""],
  );
  assert.deepEqual(currentRegion(grid, cell(1, 1)), cellBounds(cell(0, 0), cell(1, 1)));
  assert.deepEqual(currentRegion(grid, cell(2, 3)), cellBounds(cell(0, 3), cell(2, 3)));
  assert.equal(currentRegion(grid, cell(0, 2)), null);
  assert.equal(currentRegion(grid, cell(2, 0)), null);
});

test("internal blanks, zero, false and formulas belong to the same region", () => {
  const grid = sheet(["0", "1", ""], ["FALSE", "", "=1"], ["", "2", "3"]);
  const expected = cellBounds(cell(0, 0), cell(2, 2));
  assert.deepEqual(currentRegion(grid, cell(1, 1)), expected);
  assert.deepEqual(currentRegion(grid, cell(2, 2)), expected);
});

test("diagonal data expands in either direction and stops at the worksheet edges", () => {
  const grid = sheet(["1", "", ""], ["", "2", ""], ["", "", "3"]);
  for (const index of [0, 2]) {
    assert.deepEqual(currentRegion(grid, cell(index, index)), cellBounds(cell(0, 0), cell(2, 2)));
  }
});

test("isolated data forms a one-cell region and formatting alone does not", () => {
  const grid = sheet(["1", "", ""]);
  grid.cells[0][2].alignment = "right";
  assert.deepEqual(currentRegion(grid, cell(0, 0)), cellBounds(cell(0, 0), cell(0, 0)));
  assert.equal(currentRegion(grid, cell(0, 2)), null);
  assert.equal(currentRegion(grid, cell(1, 0)), null);
});

test("region detection follows edits that join or split blocks without moving the active cell", () => {
  const grid = sheet(["1", "2", "", "3", "4"]);
  const active = cell(0, 1);
  const original = cellBounds(cell(0, 0), active);
  const gap = grid.cells[0][2];
  assert.equal(selectAllTarget(grid, active, original), "sheet");
  grid.cells[0][2] = { ...gap, formula: "=A1", value: null };
  const joined = cellBounds(cell(0, 0), cell(0, 4));
  assert.deepEqual(selectAllTarget(grid, active, original), joined);
  assert.deepEqual(currentRegion(grid, active), joined);
  grid.cells[0][2] = gap;
  assert.deepEqual(currentRegion(grid, active), original);
  assert.deepEqual(active, cell(0, 1));
});

test("the region-only target stays fixed when Ctrl+A would expand a full column", () => {
  const grid = sheet(["", "1", ""], ["", "2", ""], ["", "3", ""]);
  const active = cell(1, 1);
  const column = cellBounds(cell(0, 1), cell(2, 1));
  assert.deepEqual(currentRegion(grid, active), column);
  assert.equal(selectAllTarget(grid, active, column), "sheet");
  assert.deepEqual(currentRegion(grid, active), column);
});
