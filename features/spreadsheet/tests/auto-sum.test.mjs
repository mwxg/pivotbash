import assert from "node:assert/strict";
import test from "node:test";
import { autoSum } from "../auto-sum.ts";
import { editorArrow } from "../editing/keyboard-point.ts";
import { lockPointReference, pointReference } from "../editing/point.ts";
import { parseRange } from "../ranges.ts";
import { editCell, pasteCells } from "../workbook.ts";
import { bookFromInputs } from "./helpers.mjs";

const plan = (book, address) => autoSum(book.sheets[0], parseRange(address));
function totals(book, address) {
  const result = plan(book, address);
  assert.equal(result.kind, "write");
  return pasteCells(book, 0, result.rowIndex, result.columnIndex, result.block).sheets[0].cells;
}

test("prefer numbers above, including calculated values, zeros and negatives, stopping at a heading", () => {
  const book = bookFromInputs(["", "100"], ["", "Header"], ["", "-1"], ["", "0"], ["", "=2+3"], ["8", ""]);
  const result = plan(book, "B6");
  assert.equal(result.kind, "edit");
  const { edit, caret } = result;
  assert.equal(edit.draft, "=SUM(B3:B5)");
  assert.equal(edit.mode, "point");
  assert.equal(caret, edit.draft.indexOf(")"));
  const original = book.sheets[0].cells[5][1];
  const updated = pasteCells(book, 0, 5, 1, [[editCell(original, edit.draft)]]);
  assert.equal(updated.sheets[0].cells[5][1].value, 4);
  assert.equal(original.value, null);
});

test("fallback to the left stops at gaps and supports keyboard adjustment and locking", () => {
  const book = bookFromInputs(["99", "", "1", "2", ""]);
  const { edit } = plan(book, "E1");
  assert.equal(edit.draft, "=SUM(C1:D1)");
  const step = editorArrow(book.sheets[0], edit, null, { rowIndex: 0, columnIndex: -1 }, true);
  const adjusted = pointReference(edit, null, step.anchor, step.extent);
  assert.equal(adjusted.draft, "=SUM(C1)");
  assert.equal(lockPointReference(edit).draft, "=SUM($C$1:$D$1)");
});

test("no adjacent numbers leaves the caret inside an empty SUM for manual pointing", () => {
  const book = bookFromInputs(["42", "7"], ["", ""]);
  const { edit, caret } = plan(book, "A1");
  assert.equal(edit.draft, "=SUM()");
  assert.equal(caret, 5);
  const selection = { start: caret, end: caret };
  const move = editorArrow(book.sheets[0], edit, selection, { rowIndex: 0, columnIndex: 1 });
  assert.equal(pointReference(edit, selection, move.anchor).draft, "=SUM(B1)");
  assert.equal(book.sheets[0].cells[0][0].value, 42);
});

test("total multiple columns below the selection or in an included empty row", () => {
  const book = bookFromInputs(["Item", "1", "4"], ["Other", "2", "5"], ["", "", ""]);
  book.sheets[0].cells[2][1].alignment = "left";
  for (const address of ["A1:C2", "A1:C3", "A3:C3"]) {
    const rows = totals(book, address);
    assert.deepEqual(rows[2].map(cell => cell.value), [null, 3, 9]);
    assert.equal(rows[2][1].alignment, "left");
    assert.equal(rows[2][2].formula, "=SUM(C1:C2)");
  }
});

test("total a single row or use an empty right column for multiple row totals", () => {
  const book = bookFromInputs(["1", "2", ""], ["3", "4", ""]);
  for (const address of ["A1:B1", "A1:C1"]) {
    assert.equal(totals(book, address)[0][2].value, 3);
  }
  for (const address of ["A1:C2", "C1:C2"]) {
    const rows = totals(book, address);
    assert.deepEqual(rows.map(row => row[2].value), [3, 7]);
  }
});

test("blocked totals never overwrite data or partially write a block", () => {
  const book = bookFromInputs(["1", "2"], ["3", "4"], ["", "=5"]);
  const original = structuredClone(book);
  for (const address of ["A1:B2", "A1:B3", "A1:B1"]) assert.equal(plan(book, address), null);
  assert.deepEqual(book, original);
  assert.equal(plan(bookFromInputs(["", ""], ["", ""]), "A1:B2"), null);
});
