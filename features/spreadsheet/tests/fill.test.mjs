import assert from "node:assert/strict";
import test from "node:test";
import { fillCells } from "../fill.ts";
import { parseRange } from "../ranges.ts";
import { createCell, createSheet, updateCell } from "../workbook.ts";
import { bookFromInputs } from "./helpers.mjs";

test("fill down copies the top row, translates locks and refreshes outside dependents", () => {
  const original = bookFromInputs(
    ["2", "Apple", "=A1*$A$1", "=C3+1"],
    ["3", "old", "99", ""],
    ["5", "", "", ""],
  );
  const snapshot = structuredClone(original);
  const result = fillCells(original, 0, parseRange("B1:C3"), "down");
  const rows = result.sheets[0].cells;
  assert.deepEqual(rows.map(row => row[1].value), ["Apple", "Apple", "Apple"]);
  assert.deepEqual(rows.map(row => row[2].value), [4, 6, 10]);
  assert.equal(rows[2][2].formula, "=A3*$A$1");
  assert.equal(rows[0][3].value, 11);
  assert.equal(rows[0][2], original.sheets[0].cells[0][2]);
  assert.deepEqual(original, snapshot);
});

test("fill right uses each row's leftmost cell and recalculates the complete rectangle", () => {
  const original = bookFromInputs(["1", "2", "3", "4"], ["7", "", "", ""], ["=A$1+$A2", "", "", ""]);
  const rows = fillCells(original, 0, parseRange("A2:D3"), "right").sheets[0].cells;
  assert.deepEqual(rows[1].map(cell => cell.value), [7, 7, 7, 7]);
  assert.deepEqual(rows[2].map(cell => cell.value), [8, 9, 10, 11]);
  assert.equal(rows[2][3].formula, "=D$1+$A2");
  assert.equal(rows[0], original.sheets[0].cells[0]);
});

test("fill down expands running totals and updates downstream results after an edit", () => {
  const original = bookFromInputs(
    ["10", "=SUM($A$1:A1)", "=MAX(B1:B4)"],
    ["20", "", ""],
    ["30", "", ""],
    ["40", "", ""],
  );
  const filled = fillCells(original, 0, parseRange("B1:B4"), "down");
  const totals = filled.sheets[0].cells.map(row => row[1]);
  assert.deepEqual(totals.map(cell => cell.formula),
    ["=SUM($A$1:A1)", "=SUM($A$1:A2)", "=SUM($A$1:A3)", "=SUM($A$1:A4)"]);
  assert.deepEqual(totals.map(cell => cell.value), [10, 30, 60, 100]);
  const edited = updateCell(filled, 0, 1, 0, 5);
  assert.deepEqual(edited.sheets[0].cells.map(row => row[1].value), [10, 15, 45, 85]);
  assert.equal(edited.sheets[0].cells[0][2].value, 85);
});

test("fill right translates each summary row and preserves mixed locks", () => {
  const original = bookFromInputs(
    ["1", "text", "5"],
    ["2", "", "6"],
    ["=COUNT(A$1:A$2)", "", ""],
    ["=COUNTA($A1:A2)", "", ""],
  );
  const rows = fillCells(original, 0, parseRange("A3:C4"), "right").sheets[0].cells;
  assert.deepEqual(rows[2].map(cell => cell.value), [2, 0, 2]);
  assert.deepEqual(rows[3].map(cell => cell.value), [2, 3, 5]);
  assert.equal(rows[2][2].formula, "=COUNT(C$1:C$2)");
  assert.equal(rows[3][2].formula, "=COUNTA($A1:C2)");
});

test("single-cell fill right replaces an out-of-bounds range with a reference error", () => {
  const original = bookFromInputs(["=SUM(B1:C1)", "2", "3"]);
  const target = fillCells(original, 0, parseRange("B1"), "right").sheets[0].cells[0][1];
  assert.equal(target.formula, "=SUM(#REF!)");
  assert.deepEqual(target.value, { kind: "error", code: "#REF!" });
});

test("single cells use the neighbor above or to the left", () => {
  const original = bookFromInputs(["2", "=A1*3"], ["5", ""]);
  const down = fillCells(original, 0, parseRange("B2"), "down");
  const right = fillCells(original, 0, parseRange("B2"), "right");
  assert.equal(down.sheets[0].cells[1][1].formula, "=A2*3");
  assert.equal(down.sheets[0].cells[1][1].value, 15);
  assert.equal(right.sheets[0].cells[1][1].value, 5);
});

test("single rows and columns copy blanks, booleans and explicit formatting", () => {
  const original = bookFromInputs(["", "", "old"], ["old", "old", "old"]);
  const rows = original.sheets[0].cells;
  rows[0][0] = createCell(null, "right");
  rows[0][1] = createCell(false, "center");
  const down = fillCells(original, 0, parseRange("A2:B2"), "down");
  const right = fillCells(down, 0, parseRange("C1:C2"), "right");
  assert.deepEqual(down.sheets[0].cells[1].slice(0, 2), rows[0].slice(0, 2));
  for (const row of right.sheets[0].cells) assert.deepEqual(row[2], createCell(false, "center"));
});

test("translation uses the selected sheet's limits and leaves other sheets alone", () => {
  const first = createSheet(4, 4);
  const original = bookFromInputs(["=B1", "2"]);
  original.sheets.unshift(first);
  const result = fillCells(original, 1, parseRange("A1:B1"), "right");
  assert.equal(result.sheets[0], first);
  assert.equal(result.sheets[1].cells[0][1].formula, "=#REF!");
  assert.deepEqual(result.sheets[1].cells[0][1].value, { kind: "error", code: "#REF!" });
});

test("missing sources, invalid bounds and read-only workbooks are no-ops", () => {
  const original = bookFromInputs(["1", "2"], ["3", "4"]);
  const preview = { ...original, editable: false };
  const bounds = parseRange("A1:B2");
  assert.equal(fillCells(preview, 0, bounds, "down"), preview);
  assert.equal(fillCells(original, 1, bounds, "right"), original);
  assert.equal(fillCells(original, 0, parseRange("A1:B1"), "down"), original);
  assert.equal(fillCells(original, 0, parseRange("A1:A2"), "right"), original);
  for (const invalid of [{ firstRow: -1 }, { lastColumn: 2 }, { firstColumn: 0.5 }, { lastRow: -1 }, { lastRow: 2 }]) {
    assert.equal(fillCells(original, 0, { ...bounds, ...invalid }, "down"), original);
  }
});
