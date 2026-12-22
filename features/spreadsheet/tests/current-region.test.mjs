import assert from "node:assert/strict";
import test from "node:test";
import { currentRegion } from "../navigation.ts";
import { cellBounds } from "../ranges.ts";
import { bookFromInputs } from "./helpers.mjs";

const cell = (rowIndex, columnIndex) => ({ rowIndex, columnIndex });
const sheet = (...rows) => bookFromInputs(...rows).sheets[0];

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
