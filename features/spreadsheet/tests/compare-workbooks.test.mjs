import assert from "node:assert/strict";
import test from "node:test";
import { haveSameWorkbookValues } from "../compare-workbooks.ts";
import { createSheet, updateCell } from "../workbook.ts";

function makeWorkbook() {
  const workbook = { sheets: [createSheet(2, 2), createSheet(2, 2)] };
  return updateCell(workbook, 1, 1, 1, 42);
}

test("matching values pass across sheets even with different alignment", () => {
  const actual = updateCell(makeWorkbook(), 1, 1, 1, 42, "center");
  assert.equal(haveSameWorkbookValues(actual, makeWorkbook()), true);
});

test("a different value or type on the second sheet fails", () => {
  const expected = makeWorkbook();
  for (const value of [43, "42", false, null]) {
    assert.equal(haveSameWorkbookValues(updateCell(expected, 1, 1, 1, value), expected), false);
  }
  assert.equal(haveSameWorkbookValues(updateCell(expected, 0, 0, 0, ""), expected), false);
});

test("sheet and cell positions matter", () => {
  const actual = makeWorkbook();
  actual.sheets.reverse();
  assert.equal(haveSameWorkbookValues(actual, makeWorkbook()), false);
  actual.sheets.reverse();
  actual.sheets[1].cells[1].reverse();
  assert.equal(haveSameWorkbookValues(actual, makeWorkbook()), false);
});

test("extra or missing sheets, rows, and cells fail even when blank", () => {
  const expected = makeWorkbook();
  for (const shorten of [
    (book) => book.sheets.shift(),
    (book) => book.sheets[0].cells.pop(),
    (book) => book.sheets[0].cells[1].pop(),
  ]) {
    const shorter = makeWorkbook();
    shorten(shorter);
    assert.equal(haveSameWorkbookValues(shorter, expected), false);
    assert.equal(haveSameWorkbookValues(expected, shorter), false);
  }
});
