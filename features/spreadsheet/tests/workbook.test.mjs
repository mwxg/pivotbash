import assert from "node:assert/strict";
import test from "node:test";
import { haveSameWorkbookValues } from "../compare-workbooks.ts";
import {
  cellFromInput, createCell, createSheet, displayCellValue, initializeWorkbook, pasteCells, updateCell,
} from "../workbook.ts";
import { formulaError } from "../formulas/errors.ts";

function blank() {
  return { editable: true, sheets: [createSheet(2, 4)] };
}

function values(book) {
  return book.sheets[0].cells[0].map(cell => cell.value);
}

test("edits normalize source and immediately refresh downstream results", () => {
  const first = updateCell(blank(), 0, 0, 1, "=a1 * 2");
  const second = updateCell(first, 0, 0, 2, "=$b$1+5");
  const edited = pasteCells(second, 0, 0, 0, [[cellFromInput("30")]]);
  assert.deepEqual(values(edited), [30, 60, 65, null]);
  assert.deepEqual(values(second), [null, 0, 5, null]);
  const [, b, c] = edited.sheets[0].cells[0];
  assert.equal(b.formula, "=A1 * 2");
  assert.equal(c.formula, "=$B$1+5");
  assert.equal(displayCellValue(c), "65");
});

test("rectangular paste resolves forward references and ignores clipboard caches", () => {
  const copied = { ...cellFromInput("=b2+a2"), value: 999 };
  const book = pasteCells(blank(), 0, 0, 0, [
    [copied, cellFromInput("=a1*2")],
    [createCell(3), createCell(4)],
  ]);
  assert.deepEqual(values(book), [7, 14, null, null]);
  assert.equal(copied.value, 999);
  assert.equal(copied.formula, "=b2+a2");
  const cleared = pasteCells(book, 0, 1, 0, [[createCell(null), createCell(null)]]);
  assert.deepEqual(values(cleared), [0, 0, null, null]);
});

test("cut redirects source references and invalidates overwritten destination references", () => {
  const book = pasteCells(blank(), 0, 0, 0, [
    ["7", "=a1+1", "2", "=c1*3"].map(cellFromInput),
  ]);
  const moved = pasteCells(book, 0, 0, 2, [[createCell(7)]], { rowIndex: 0, columnIndex: 0 });
  assert.deepEqual(values(moved), [null, 8, 7, formulaError("#REF!")]);
  assert.deepEqual(values(book), [7, 8, 2, 6]);
});

test("cycles and syntax errors recover on replacement", () => {
  const book = updateCell(blank(), 0, 0, 0, "=b1");
  const loop = updateCell(book, 0, 0, 1, "=a1");
  assert.deepEqual(values(loop)[0], formulaError("#CIRC!"));
  const invalid = updateCell(loop, 0, 0, 1, "=1+");
  assert.deepEqual(values(invalid)[0], formulaError("#VALUE!"));
  assert.deepEqual(values(updateCell(invalid, 0, 0, 1, 5)), [5, 5, null, null]);
});

test("read-only initialization refreshes cached answers without changing the source", () => {
  const raw = { ...blank(), editable: false };
  raw.sheets[0].cells[0][0] = { ...cellFromInput("=b1+2"), value: 99 };
  const answer = initializeWorkbook(raw);
  assert.equal(answer.sheets[0].cells[0][0].formula, "=B1+2");
  assert.equal(values(raw)[0], 99);
  assert.equal(initializeWorkbook(answer), answer);
  assert.equal(updateCell(answer, 0, 0, 0, 9), answer);
  const submitted = pasteCells(blank(), 0, 0, 0, [[cellFromInput("=1+1")]]);
  assert.ok(haveSameWorkbookValues(submitted, answer));
});
