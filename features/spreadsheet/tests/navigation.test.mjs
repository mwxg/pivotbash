import assert from "node:assert/strict";
import test from "node:test";
import { dataBoundary, pageTarget, selectionExtent, worksheetBoundary } from "../navigation.ts";
import { cellBounds } from "../ranges.ts";
import { createSheet } from "../workbook.ts";
import { bookFromInputs } from "./helpers.mjs";

const cell = (rowIndex, columnIndex) => ({ rowIndex, columnIndex });
const down = cell(1, 0), up = cell(-1, 0), right = cell(0, 1), left = cell(0, -1);

test("a full sheet contracts to D3 without losing focus and can expand again", () => {
  const anchor = cell(0, 0), active = cell(2, 3);
  let extent = cell(49, 25);
  function shift(direction) {
    extent = selectionExtent(anchor, active,
      cell(extent.rowIndex + direction.rowIndex, extent.columnIndex + direction.columnIndex));
  }
  for (let i = 0; i < 26; i++) shift(left);
  assert.deepEqual(extent, cell(49, 3));
  for (let i = 0; i < 50; i++) shift(up);
  assert.deepEqual(extent, active);
  shift(right);
  shift(down);
  assert.deepEqual(extent, cell(3, 4));
});

test("reversed selections stop at the active cell from above and from the left", () => {
  const anchor = cell(8, 7), active = cell(4, 3);
  assert.deepEqual(selectionExtent(anchor, active, cell(9, 1)), cell(4, 1));
  assert.deepEqual(selectionExtent(anchor, active, cell(1, 9)), cell(1, 3));
  assert.deepEqual(selectionExtent(anchor, active, cell(9, 9)), active);
});

test("whole row and column selections can reverse on the axis shared with the anchor", () => {
  const active = cell(4, 3);
  assert.deepEqual(selectionExtent(cell(4, 0), active, cell(2, 1)), cell(2, 3));
  assert.deepEqual(selectionExtent(cell(0, 3), active, cell(1, 2)), cell(4, 2));
});

test("data, worksheet and page jumps stop at the active row or column", () => {
  const sheet = createSheet(20, 10);
  const anchor = cell(1, 1), active = cell(4, 3), end = cell(9, 8);
  const extend = target => selectionExtent(anchor, active, target);
  assert.deepEqual(extend(dataBoundary(sheet, end, left)), cell(9, 3));
  assert.deepEqual(extend(worksheetBoundary(sheet, end, "Home", false)), cell(9, 3));
  assert.deepEqual(extend(worksheetBoundary(sheet, end, "Home", true)), active);
  assert.deepEqual(extend(worksheetBoundary(sheet, end, "End", true)), active);
  const table = {
    parentElement: { clientHeight: 275 },
    tHead: { getBoundingClientRect: () => ({ height: 25 }) },
    tBodies: [{ rows: Array(20).fill({ getBoundingClientRect: () => ({ height: 25 }) }) }],
  };
  assert.deepEqual(extend(pageTarget(table, end, "PageUp").target), cell(4, 8));
  assert.deepEqual(selectionExtent(end, active, pageTarget(table, anchor, "PageDown").target), cell(4, 1));
});

test("Page Down and Page Up use visible rows excluding headers and preserve the column", () => {
  const row = { getBoundingClientRect: () => ({ height: 25 }) };
  const table = {
    parentElement: { clientHeight: 287 },
    tHead: row,
    tBodies: [{ rows: Array(50).fill(row) }],
  };
  assert.deepEqual(pageTarget(table, cell(7, 3), "PageDown"), { target: cell(17, 3), scrollBy: 250 });
  assert.deepEqual(pageTarget(table, cell(17, 3), "PageUp"), { target: cell(7, 3), scrollBy: -250 });
  assert.deepEqual(pageTarget(table, cell(47, 3), "PageDown"), { target: cell(49, 3), scrollBy: 50 });
  assert.deepEqual(pageTarget(table, cell(0, 3), "PageUp"), { target: cell(0, 3), scrollBy: 0 });
  table.parentElement.clientHeight = 45;
  assert.deepEqual(pageTarget(table, cell(1, 3), "PageUp"), { target: cell(0, 3), scrollBy: -25 });
});

test("Home stays in its row, Ctrl+Home goes to A1 and plain End is left alone", () => {
  const sheet = createSheet(4, 4);
  assert.deepEqual(worksheetBoundary(sheet, cell(2, 3), "Home", false), cell(2, 0));
  assert.deepEqual(worksheetBoundary(sheet, cell(2, 3), "Home", true), cell(0, 0));
  assert.equal(worksheetBoundary(sheet, cell(2, 3), "End", false), null);
  assert.deepEqual(worksheetBoundary(sheet, cell(2, 3), "End", true), cell(0, 0));
});

test("Ctrl+End uses the last occupied row and column even if their intersection is blank", () => {
  const sheet = bookFromInputs(["", "", "=1", ""], ["", "", "", ""], ["0", "", "", ""], ["", "", "", ""]).sheets[0];
  sheet.cells[3][3].alignment = "right";
  assert.deepEqual(worksheetBoundary(sheet, cell(0, 0), "End", true), cell(2, 2));
});

test("Ctrl+Arrow traverses runs, gaps and the worksheet edge in both directions", () => {
  const sheet = bookFromInputs(...["1", "2", "3", "", "", "5", "6", "", ""].map(value => [value])).sheets[0];
  let current = cell(0, 0);
  for (const [direction, rows] of [[down, [2, 5, 6, 8, 8]], [up, [6, 5, 2, 0, 0]]]) {
    for (const row of rows) {
      current = dataBoundary(sheet, current, direction);
      assert.deepEqual(current, cell(row, 0));
    }
  }
});

test("zero, text, booleans, errors and formulas with no cached result are data", () => {
  const sheet = bookFromInputs(["", "0", "text", "FALSE", "=1/0", "=1", "", "9"]).sheets[0];
  sheet.cells[0][5].value = null;
  assert.deepEqual(dataBoundary(sheet, cell(0, 0), right), cell(0, 1));
  assert.deepEqual(dataBoundary(sheet, cell(0, 1), right), cell(0, 5));
  assert.deepEqual(dataBoundary(sheet, cell(0, 7), left), cell(0, 5));
  assert.deepEqual(dataBoundary(sheet, cell(0, 5), left), cell(0, 1));
});

test("empty lines stop at the edge without wrapping", () => {
  const sheet = createSheet(3, 5);
  assert.deepEqual(dataBoundary(sheet, cell(1, 2), right), cell(1, 4));
  assert.deepEqual(dataBoundary(sheet, cell(1, 2), up), cell(0, 2));
  assert.deepEqual(dataBoundary(createSheet(1, 1), cell(0, 0), down), cell(0, 0));
});

test("Ctrl+Shift+Arrow moves the extent across the anchor and into another column", () => {
  const sheet = bookFromInputs(["1", "2"], ["3", "4"], ["5", "6"], ["", ""], ["7", "8"]).sheets[0];
  const anchor = cell(1, 0);
  let extent = anchor;
  for (const [direction, row, column] of [[down, 2, 0], [down, 4, 0], [up, 2, 0], [up, 0, 0], [right, 0, 1]]) {
    extent = selectionExtent(anchor, anchor, dataBoundary(sheet, extent, direction));
    assert.deepEqual(extent, cell(row, column));
  }
  assert.deepEqual(cellBounds(anchor, extent), { firstRow: 0, lastRow: 1, firstColumn: 0, lastColumn: 1 });
});
