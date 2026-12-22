import assert from "node:assert/strict";
import test from "node:test";
import { entryBlock, entryFromInput, isEntryShortcut } from "../entry.ts";
import { autocompleteKey } from "../editing/function-autocomplete.ts";
import { pointReference } from "../editing/point.ts";
import { fillCells } from "../fill.ts";
import { cellBounds } from "../ranges.ts";
import { cellFromInput, pasteCells } from "../workbook.ts";
import { bookFromInputs } from "./helpers.mjs";

const cell = (rowIndex, columnIndex) => ({ rowIndex, columnIndex });
const range = (r1, c1, r2, c2) => cellBounds(cell(r1, c1), cell(r2, c2));

test("Ctrl+Enter commits without accepting an autocomplete suggestion or claiming other modifiers", () => {
  const event = { key: "Enter", ctrlKey: true };
  assert.ok(isEntryShortcut(event));
  assert.equal(autocompleteKey(event, 3, 0), null);
  for (const modifier of ["altKey", "metaKey", "shiftKey"]) {
    assert.equal(isEntryShortcut({ ...event, [modifier]: true }), false);
  }
  assert.equal(isEntryShortcut({ ...event, ctrlKey: false }), false);
  assert.equal(isEntryShortcut({ ...event, key: "Tab" }), false);
});

test("point mode translates the draft from the edited cell instead of the pointed cell", () => {
  const book = bookFromInputs(["3", ""], ["5", ""]);
  const edit = { ...cell(1, 1), mode: "enter", draft: "=" };
  const pointed = pointReference(edit, { start: 1, end: 1 }, cell(1, 0), cell(1, 0));
  const result = enter(book, range(0, 1, 1, 1), pointed, pointed.draft);
  assert.deepEqual(result.sheets[0].cells.map(row => row[1].value), [3, 5]);
});

test("relative formulas translate down a column and update outside dependents", () => {
  const book = bookFromInputs(["2", "", "=SUM(B1:B3)"], ["4", "", ""], ["6", "", ""]);
  const result = enter(book, range(0, 1, 2, 1), cell(0, 1), "=A1*2");
  const rows = result.sheets[0].cells;
  assert.deepEqual(rows.map(row => row[1].formula), ["=A1*2", "=A2*2", "=A3*2"]);
  assert.deepEqual(rows.map(row => row[1].value), [4, 8, 12]);
  assert.equal(rows[0][2].value, 24);
});

test("mixed locks translate in both directions from an interior active cell", () => {
  const book = bookFromInputs(["1", "2", "3", "4"], ["5", "", "", ""], ["6", "", "", ""], ["7", "", "", ""]);
  const result = enter(book, range(3, 3, 1, 1), cell(2, 2), "=$A3+C$1+$A$1");
  const rows = result.sheets[0].cells;
  assert.equal(rows[1][1].formula, "=$A2+B$1+$A$1");
  assert.equal(rows[2][2].formula, "=$A3+C$1+$A$1");
  assert.equal(rows[3][3].formula, "=$A4+D$1+$A$1");
  assert.equal(rows[1][1].value, 8);
  assert.equal(rows[3][3].value, 12);
});

test("out-of-bounds translations produce reference errors only at affected destinations", () => {
  const book = bookFromInputs(["2", "3"], ["", ""]);
  const result = enter(book, range(1, 0, 1, 1), cell(1, 1), "=SUM(A1:B1)");
  const [left, right] = result.sheets[0].cells[1];
  assert.equal(left.formula, "=SUM(#REF!)");
  assert.equal(left.value.code, "#REF!");
  assert.equal(right.value, 5);
});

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

test("a single-cell entry changes only the target and respects read-only workbooks", () => {
  const book = bookFromInputs(["left", "old", "right"]);
  const bounds = range(0, 1, 0, 1);
  const source = cell(0, 1);
  const result = enter(book, bounds, source, "new");
  assert.deepEqual(result.sheets[0].cells[0].map(c => c.value), ["left", "new", "right"]);
  const readOnly = { ...book, editable: false };
  assert.equal(enter(readOnly, bounds, source, "new"), readOnly);
});

test("reusing unchanged source values preserves text that looks numeric or Boolean", () => {
  const sheet = bookFromInputs(["", ""]).sheets[0];
  for (const value of ["0012", "FALSE", false]) {
    const original = { ...sheet.cells[0][0], value };
    const block = entryBlock(sheet, range(0, 0, 0, 1), cell(0, 0), original);
    assert.deepEqual(block[0].map(c => c.value), [value, value]);
  }
});

test("fill down after a horizontal formula entry translates each column independently", () => {
  const book = bookFromInputs(["2", "", ""], ["3", "", ""]);
  const entered = enter(book, range(0, 1, 0, 2), cell(0, 1), "=A1*2");
  const result = fillCells(entered, 0, range(0, 1, 1, 2), "down");
  const rows = result.sheets[0].cells;
  assert.deepEqual(rows[1].map(c => c.formula), [null, "=A2*2", "=B2*2"]);
  assert.deepEqual(rows[1].map(c => c.value), [3, 6, 12]);
});
