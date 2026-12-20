import assert from "node:assert/strict";
import test from "node:test";
import { cellFromInput, initializeWorkbook, pasteCells, updateCell } from "../workbook.ts";
import { formulaError } from "../formulas/errors.ts";

const a1 = { rowIndex: 0, columnIndex: 0 };

function book(...rows) {
  const cells = rows.map(row => row.map(cellFromInput));
  return initializeWorkbook({ editable: true, sheets: [{ cells }] });
}

test("overlapping moves redirect each original reference once and invalidate the displaced target", () => {
  const original = book(["1", "2", "3", "=A1+B1+C1"]);
  const row = original.sheets[0].cells[0];
  const result = pasteCells(original, 0, 0, 1, [row.slice(0, 2)], a1);
  const moved = result.sheets[0].cells[0];
  assert.deepEqual(moved.map(cell => cell.value), [null, 1, 2, formulaError("#REF!")]);
  assert.equal(moved[3].formula, "=B1+C1+#REF!");
  assert.deepEqual(row.map(cell => cell.value), [1, 2, 3, 6]);
});

test("a rectangle redirects internal and external references while retaining locks and unrelated rows", () => {
  const original = book(
    ["10", "=$A1*2", "=B$1+5", "", ""],
    ["20", "=A2+$A$1", "=$B$2", "", ""],
    ["", "", "", "", ""],
    ["", "", "", "", ""],
    ["", "", "=D5+1", "9", ""],
  );
  const rows = original.sheets[0].cells;
  const block = rows.slice(0, 2).map(row => row.slice(0, 2));
  const result = pasteCells(original, 0, 2, 3, block, a1);
  const cells = result.sheets[0].cells;
  assert.equal(cells[2][4].formula, "=$D3*2");
  assert.equal(cells[3][4].formula, "=D4+$D$3");
  assert.equal(cells[0][2].formula, "=E$3+5");
  assert.equal(cells[1][2].formula, "=$E$4");
  assert.equal(cells[0][2].value, 25);
  assert.equal(cells[1][2].value, 30);
  assert.equal(cells[4], rows[4]);
  assert.equal(block[0][1].formula, "=$A1*2");
});

test("a moved formula retains outside references and other sheets stay untouched", () => {
  const original = book(["=B1+1", "2", "", "=A1"]);
  const other = book(["7", "=A1"]).sheets[0];
  const workbook = { ...original, sheets: [...original.sheets, other] };
  const result = pasteCells(workbook, 0, 0, 2, [[original.sheets[0].cells[0][0]]], a1);
  const row = result.sheets[0].cells[0];
  assert.equal(row[2].formula, "=B1+1");
  assert.equal(row[3].formula, "=C1");
  assert.equal(row[3].value, 3);
  assert.equal(result.sheets[1], other);
});

test("ordinary pastes and stale cuts leave dependent addresses intact", () => {
  const original = book(["1", "2", "=A1+B1"]);
  const block = [[original.sheets[0].cells[0][0]]];
  const changed = updateCell(original, 0, 0, 0, 10);
  for (const source of [undefined, a1]) {
    const result = pasteCells(changed, 0, 0, 1, block, source);
    const row = result.sheets[0].cells[0];
    assert.equal(row[2].formula, "=A1+B1");
    assert.deepEqual(row.map(cell => cell.value), [10, 1, 11]);
  }
});

test("same-position, out-of-bounds and read-only moves leave the workbook untouched", () => {
  const original = book(["1", "=A1"]);
  const block = [[original.sheets[0].cells[0][0]]];
  const preview = { ...original, editable: false };
  assert.equal(pasteCells(original, 0, 0, 0, block, a1), original);
  assert.equal(pasteCells(original, 0, 0, 2, block, a1), original);
  assert.equal(pasteCells(preview, 0, 0, 1, block, a1), preview);
});
