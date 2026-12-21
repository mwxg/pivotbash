import assert from "node:assert/strict";
import test from "node:test";
import { pasteCells, updateCell } from "../workbook.ts";
import { bookFromInputs } from "./helpers.mjs";
import { formulaError } from "../formulas/errors.ts";

const a1 = { rowIndex: 0, columnIndex: 0 };

test("moving a dataset redirects nested ranges and subsequent edits follow the destination", () => {
  const original = bookFromInputs(
    ["2", "4", "", "", "=AVERAGE(MIN($A1:B$2),MAX(B2:A1))", "=E1*2"],
    ["6", "8", "", "", "", ""],
    ["", "", "", "", "", ""],
    ["", "", "", "", "", ""],
    ["", "", "", "", "=SUM(F5)", "7"],
  );
  const rows = original.sheets[0].cells;
  const block = rows.slice(0, 2).map(row => row.slice(0, 2));
  const moved = pasteCells(original, 0, 2, 2, block, a1);
  const cells = moved.sheets[0].cells;
  assert.deepEqual(cells.slice(0, 2).map(row => row.slice(0, 2).map(cell => cell.value)),
    [[null, null], [null, null]]);
  assert.equal(cells[0][4].formula, "=AVERAGE(MIN($C3:D$4),MAX(D4:C3))");
  assert.deepEqual(cells[0].slice(4).map(cell => cell.value), [5, 10]);
  assert.equal(cells[4], rows[4]);
  const edited = updateCell(moved, 0, 3, 3, 18);
  const reused = updateCell(edited, 0, 0, 0, 100);
  assert.deepEqual(reused.sheets[0].cells[0].slice(4).map(cell => cell.value), [10, 20]);
  assert.equal(rows[0][4].formula, "=AVERAGE(MIN($A1:B$2),MAX(B2:A1))");
});

test("moving either endpoint or an interior cell preserves range boundaries and refreshes totals", () => {
  const original = bookFromInputs(["2", "3", "5", "", "=SUM(A1:C1)", "=COUNT(A1:C1)"]);
  const row = original.sheets[0].cells[0];
  for (const columnIndex of [0, 1, 2]) {
    const cell = row[columnIndex];
    const moved = pasteCells(original, 0, 0, 3, [[cell]], { rowIndex: 0, columnIndex });
    const result = moved.sheets[0].cells[0];
    assert.equal(result[columnIndex].value, null);
    assert.equal(result[3].value, cell.value);
    assert.deepEqual(result.slice(4).map(c => c.formula), ["=SUM(A1:C1)", "=COUNT(A1:C1)"]);
    assert.deepEqual(result.slice(4).map(c => c.value), [10 - cell.value, 2]);
  }
});

test("a moved function follows only data moved alongside it", () => {
  const original = bookFromInputs(["2", "3", "=SUM(A1:B1,G1:H1)", "", "", "", "7", "8", "=MAX(C1,0)"]);
  const row = original.sheets[0].cells[0];
  const together = pasteCells(original, 0, 0, 3, [row.slice(0, 3)], a1).sheets[0].cells[0];
  assert.equal(together[5].formula, "=SUM(D1:E1,G1:H1)");
  assert.equal(together[8].formula, "=MAX(F1,0)");
  assert.equal(together[8].value, 20);

  const alone = pasteCells(original, 0, 0, 5, [[row[2]]], { rowIndex: 0, columnIndex: 2 });
  assert.deepEqual(alone.sheets[0].cells[0][5], row[2]);
  assert.equal(alone.sheets[0].cells[0][8].formula, "=MAX(F1,0)");
});

test("overlapping cuts distinguish moved, overwritten and partially covered ranges", () => {
  const original = bookFromInputs([
    "1", "2", "3", "4", "5", "=SUM(A1:C1)", "=SUM(D1:E1)", "=SUM(C1:E1)", "=SUM(E1:F1)",
  ]);
  const block = [original.sheets[0].cells[0].slice(0, 3)];
  const row = pasteCells(original, 0, 0, 2, block, a1).sheets[0].cells[0];
  assert.deepEqual(row.slice(5).map(cell => cell.formula),
    ["=SUM(C1:E1)", "=SUM(#REF!)", "=SUM(C1:E1)", "=SUM(E1:F1)"]);
  assert.deepEqual(row.map(cell => cell.value), [null, null, 1, 2, 3, 6, formulaError("#REF!"), 6, 9]);
});

test("a stale multi-cell cut pastes the snapshot without clearing or redirecting either range", () => {
  const original = bookFromInputs(["1", "2", "3", "4", "=SUM(A1:B1)", "=SUM(C1:D1)"]);
  const block = [original.sheets[0].cells[0].slice(0, 2)];
  const changed = updateCell(original, 0, 0, 1, 20);
  const row = pasteCells(changed, 0, 0, 2, block, a1).sheets[0].cells[0];
  assert.deepEqual(row.map(cell => cell.value), [1, 20, 1, 2, 21, 3]);
  assert.deepEqual(row.slice(4).map(cell => cell.formula), ["=SUM(A1:B1)", "=SUM(C1:D1)"]);
});

test("overlapping moves redirect each original reference once and invalidate the displaced target", () => {
  const original = bookFromInputs(["1", "2", "3", "=A1+B1+C1"]);
  const row = original.sheets[0].cells[0];
  const result = pasteCells(original, 0, 0, 1, [row.slice(0, 2)], a1);
  const moved = result.sheets[0].cells[0];
  assert.deepEqual(moved.map(cell => cell.value), [null, 1, 2, formulaError("#REF!")]);
  assert.equal(moved[3].formula, "=B1+C1+#REF!");
  assert.deepEqual(row.map(cell => cell.value), [1, 2, 3, 6]);
});

test("a rectangle redirects internal and external references while retaining locks and unrelated rows", () => {
  const original = bookFromInputs(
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
  const original = bookFromInputs(["=B1+1", "2", "", "=A1"]);
  const other = bookFromInputs(["7", "=A1"]).sheets[0];
  const workbook = { ...original, sheets: [...original.sheets, other] };
  const result = pasteCells(workbook, 0, 0, 2, [[original.sheets[0].cells[0][0]]], a1);
  const row = result.sheets[0].cells[0];
  assert.equal(row[2].formula, "=B1+1");
  assert.equal(row[3].formula, "=C1");
  assert.equal(row[3].value, 3);
  assert.equal(result.sheets[1], other);
});

test("ordinary pastes and stale cuts leave dependent addresses intact", () => {
  const original = bookFromInputs(["1", "2", "=A1+B1"]);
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
  const original = bookFromInputs(["1", "=A1"]);
  const block = [[original.sheets[0].cells[0][0]]];
  const preview = { ...original, editable: false };
  assert.equal(pasteCells(original, 0, 0, 0, block, a1), original);
  assert.equal(pasteCells(original, 0, 0, 2, block, a1), original);
  assert.equal(pasteCells(preview, 0, 0, 1, block, a1), preview);
});
