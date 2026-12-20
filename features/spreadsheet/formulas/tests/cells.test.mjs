import assert from "node:assert/strict";
import test from "node:test";
import { formulaError } from "../errors.ts";
import { readClipboardCells } from "../../clipboard.ts";
import { haveSameWorkbookValues } from "../../compare-workbooks.ts";
import { cellFromInput, createCell, displayCellValue, pasteCells } from "../../workbook.ts";

function workbook(cell) {
  return { editable: true, sheets: [{ cells: [[cell, createCell(null)]] }] };
}

test("formula source survives until a calculated value is available", () => {
  const cell = cellFromInput("=$A1 + B$2");
  assert.equal(cell.formula, "=$A1 + B$2");
  assert.equal(cell.value, null);
  assert.equal(displayCellValue(cell), cell.formula);
  assert.equal(displayCellValue({ ...cell, value: 0 }), "0");
  assert.deepEqual(cellFromInput("42"), createCell(42));
  assert.deepEqual(cellFromInput(""), createCell(null));
  assert.deepEqual(cellFromInput("a=b"), createCell("a=b"));
  assert.equal(haveSameWorkbookValues(workbook(cell), workbook(createCell(null))), false);
});

test("errors compare by code and remain distinct from text", () => {
  const cell = createCell(formulaError("#REF!"));
  assert.equal(displayCellValue(cell), "#REF!");
  const book = workbook(cell);
  assert.ok(haveSameWorkbookValues(book, JSON.parse(JSON.stringify(book))));
  assert.equal(haveSameWorkbookValues(book, workbook(createCell("#REF!"))), false);
  assert.equal(haveSameWorkbookValues(book, workbook(createCell(formulaError("#VALUE!")))), false);
});

test("a stale cut cannot clear a different formula with the same result", () => {
  const source = { ...cellFromInput("=2+2"), value: 4 };
  const copied = { ...cellFromInput("=1+3"), value: 4 };
  const result = pasteCells(workbook(source), 0, 0, 1, [[copied]], { rowIndex: 0, columnIndex: 0 });
  assert.deepEqual(result.sheets[0].cells[0], [source, copied]);
});

test("clipboard validates formula and error fields and accepts legacy cells", () => {
  function read(cell) {
    return readClipboardCells({
      types: [],
      getData: (type) => type === "application/x-pivotbash-cells+json" ? JSON.stringify([[cell]]) : "",
    });
  }
  const cell = { ...cellFromInput("=1/0"), value: formulaError("#DIV/0!") };
  assert.deepEqual(read(cell).block[0][0], cell);
  assert.deepEqual(read({ value: 1, alignment: "right" }).block[0][0], createCell(1, "right"));
  assert.equal(read({ ...cell, formula: 12 }), null);
  assert.equal(read({ ...cell, value: { kind: "error", code: "unknown" } }), null);
});
