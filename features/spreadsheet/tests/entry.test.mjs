import assert from "node:assert/strict";
import test from "node:test";
import { entryBlock, entryFromInput } from "../entry.ts";
import { cellBounds } from "../ranges.ts";
import { cellFromInput, pasteCells } from "../workbook.ts";
import { bookFromInputs } from "./helpers.mjs";

const cell = (rowIndex, columnIndex) => ({ rowIndex, columnIndex });
const range = (r1, c1, r2, c2) => cellBounds(cell(r1, c1), cell(r2, c2));

function enter(book, bounds, source, input) {
  const block = entryBlock(book.sheets[0], bounds, source, entryFromInput(input));
  assert.ok(block);
  return pasteCells(book, 0, bounds.firstRow, bounds.firstColumn, block);
}

test("a rectangular entry replaces values and formulas while preserving destination alignment", () => {
  const book = bookFromInputs(["keep", "=1", "2"], ["keep", "3", "4"]);
  book.sheets[0].cells[0][1].alignment = "center";
  book.sheets[0].cells[1][2].alignment = "right";
  const before = structuredClone(book);
  for (const [input, expected] of [["hello", "hello"], ["0", 0], ["FALSE", false], ["TRUE", true], ["", null]]) {
    const result = enter(book, range(1, 2, 0, 1), cell(1, 2), input);
    const rows = result.sheets[0].cells;
    for (const row of rows) {
      assert.equal(row[0].value, "keep");
      for (const target of row.slice(1)) {
        assert.equal(target.value, expected);
        assert.equal(target.formula, null);
      }
    }
    assert.equal(rows[0][1].alignment, "center");
    assert.equal(rows[1][2].alignment, "right");
    assert.deepEqual(book, before);
  }
});

test("all entered values are available to dependent formulas in the same update", () => {
  const book = bookFromInputs(["1", "2", "=SUM(A1:B1)"]);
  const result = enter(book, range(0, 0, 0, 1), cell(0, 0), "7");
  assert.equal(result.sheets[0].cells[0][2].value, 14);
});

test("reject an invalid range or an edit outside the selection without a partial block", () => {
  const sheet = bookFromInputs(["", ""], ["", ""]).sheets[0];
  const entry = cellFromInput("5");
  for (const bounds of [range(0, 0, 2, 1), range(0, 0, 1, 2), range(-1, 0, 1, 1), range(1, 0, 1, 1)]) {
    assert.equal(entryBlock(sheet, bounds, cell(0, 0), entry), null);
  }
});
