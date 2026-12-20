import assert from "node:assert/strict";
import test from "node:test";
import { createCell, createSheet, editCell, resolveAlignment, updateCell } from "../workbook.ts";
import { formulaError } from "../formulas/errors.ts";

test("General resolves from the value type, including zero and false", () => {
  for (const [value, expected] of [
    [0, "right"], [-1.5, "right"], ["42", "left"], [null, "left"],
    [true, "center"], [false, "center"], [formulaError("#REF!"), "center"],
  ]) {
    const cell = createCell(value);
    assert.equal(cell.alignment, "general");
    assert.equal(resolveAlignment(cell), expected);
  }
});

test("General follows changes in a referenced cell without changing the stored alignment", () => {
  const original = { editable: true, sheets: [createSheet(1, 2)] };
  let book = updateCell(original, 0, 0, 1, "=A1");
  for (const [input, expected] of [[10, "right"], ["Apple", "left"], ["=1/0", "center"], [0, "right"]]) {
    book = updateCell(book, 0, 0, 0, input);
    const result = book.sheets[0].cells[0][1];
    assert.equal(result.alignment, "general");
    assert.equal(resolveAlignment(result), expected);
  }
});

test("manual alignment survives edits, clearing and recalculation until reset", () => {
  for (const alignment of ["left", "center", "right"]) {
    const cell = createCell(10, alignment);
    for (const input of ["Hello", "12", "=1+2", ""]) {
      assert.equal(editCell(cell, input).alignment, alignment);
    }
  }
  const initial = { editable: true, sheets: [createSheet(1, 1)] };
  const manual = updateCell(initial, 0, 0, 0, "Hello", "left");
  const formula = updateCell(manual, 0, 0, 0, "=2+3");
  assert.equal(resolveAlignment(formula.sheets[0].cells[0][0]), "left");
  const reset = updateCell(formula, 0, 0, 0, "=2+3", "general");
  assert.equal(resolveAlignment(reset.sheets[0].cells[0][0]), "right");
});
