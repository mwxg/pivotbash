import assert from "node:assert/strict";
import test from "node:test";
import { cellFromInput, createCell } from "../../workbook.ts";
import { formulaError } from "../errors.ts";
import { recalculateWorkbook } from "../recalculate.ts";

function sheet(...rows) {
  return { cells: rows.map(row => row.map(value =>
    typeof value === "string" ? cellFromInput(value) : createCell(value))) };
}

function calculate(...rows) {
  const book = recalculateWorkbook({ editable: true, sheets: [sheet(...rows)] });
  return book.sheets[0].cells.map(row => row.map(cell => cell.value));
}

test("resolves forward, repeated and shared dependencies across rows", () => {
  assert.deepEqual(calculate(
    ["=B1+C1", "=A2+A2", "=$a$2*3"],
    ["=B2+1", 4, "=A1+B1"],
  ), [[25, 10, 15], [5, 4, 35]]);
});

test("each pass ignores stale formula values and updates the entire chain", () => {
  const input = { editable: true, sheets: [sheet([10, "=A1*2", "=B1+5"])] };
  const first = recalculateWorkbook(input);
  const [, b, c] = first.sheets[0].cells[0];
  assert.deepEqual([b.value, c.value], [20, 25]);
  const changed = { editable: true, sheets: [{ cells: [[createCell(30), b, c]] }] };
  const next = recalculateWorkbook(changed);
  assert.deepEqual(next.sheets[0].cells[0].map(cell => cell.value), [30, 60, 65]);
  assert.deepEqual([b.value, c.value], [20, 25]);
});

test("direct and indirect cycles propagate to dependents and spare unrelated cells", () => {
  const error = formulaError("#CIRC!");
  assert.deepEqual(calculate(["=A1+1", "=C1", "=D1", "=B1", "=B1+2", "=G1*2", 4]),
    [[error, error, error, error, error, 8, 4]]);
});

test("function arguments and reversed range interiors detect self-references", () => {
  const cycle = formulaError("#CIRC!");
  assert.deepEqual(calculate(
    [0, 1, 2],
    [2, "=AVERAGE(1,SUM($C$3:A1))", 3],
    [4, 5, 6],
  ), [[0, 1, 2], [2, cycle, 3], [4, 5, 6]]);
  assert.deepEqual(calculate(["=SUM(A1:B1)", 1, "=SUM(1,-C1*2)"]), [[cycle, 1, cycle]]);
});

test("indirect range cycles reach dependents and clear after the interior cell changes", () => {
  const cycle = formulaError("#CIRC!");
  const cyclic = recalculateWorkbook({ editable: true, sheets: [
    sheet(["=SUM(B1:D1)", 2, "=A1", 3, "=A1+1", "=B1+D1"]),
  ] });
  const row = cyclic.sheets[0].cells[0];
  assert.deepEqual(row.map(cell => cell.value), [cycle, 2, cycle, 3, cycle, 5]);
  const fixed = recalculateWorkbook({ editable: true, sheets: [
    { cells: [row.map((cell, i) => i === 2 ? createCell(4) : cell)] },
  ] });
  const unknown = formulaError("#NAME?");
  assert.deepEqual(fixed.sheets[0].cells[0].map(cell => cell.value), [unknown, 2, 4, 3, unknown, 5]);
  assert.equal(recalculateWorkbook(fixed), fixed);
});

test("repeated and overlapping ranges release all dependencies", () => {
  assert.deepEqual(calculate(["=SUM(B1:C1,C1:D1,B1:C1,C1)", "=C1+1", "=D1+1", "=2+2"]),
    [[formulaError("#NAME?"), 6, 5, 4]]);
});

test("invalid ranges add no partial dependencies and leave other arguments active", () => {
  assert.deepEqual(calculate(["=SUM(A1:A999999999)", "=SUM(B1,Z1:Z9)", "=2*3"]),
    [[formulaError("#NAME?"), formulaError("#CIRC!"), 6]]);
});

test("breaking a cycle clears cached errors on the next pass", () => {
  const cyclic = recalculateWorkbook({ editable: true, sheets: [sheet(["=B1", "=A1", "=A1+2"])] });
  const [a, , c] = cyclic.sheets[0].cells[0];
  const fixed = recalculateWorkbook({ editable: true, sheets: [{ cells: [[a, createCell(5), c]] }] });
  assert.deepEqual(fixed.sheets[0].cells[0].map(cell => cell.value), [5, 5, 7]);
});

test("syntax, arithmetic and reference errors propagate without stopping other calculations", () => {
  const syntax = formulaError("#VALUE!");
  const division = formulaError("#DIV/0!");
  const missing = formulaError("#REF!");
  assert.deepEqual(calculate(["=1+", "=A1+2", "=1/0", "=C1", "=Z9", "=E1", null, "=G1+2", "=G1"]),
    [[syntax, syntax, division, division, missing, missing, null, 2, 0]]);
});

test("read-only sheets resolve references locally and retain source and formatting", () => {
  const first = sheet([1, "=$a1"]);
  first.cells[0][1].alignment = "center";
  const input = { editable: false, sheets: [first, sheet([2, "=A1"])] };
  const result = recalculateWorkbook(input);
  assert.equal(result.editable, false);
  assert.deepEqual(result.sheets[0].cells[0][1], { formula: "=$a1", value: 1, alignment: "center" });
  assert.equal(result.sheets[1].cells[0][1].value, 2);
  assert.equal(first.cells[0][1].value, null);
});

test("only changed rows and cells are replaced and a stable pass returns the same workbook", () => {
  const original = sheet([1, "=A1", "=1/0"], [2, 3, 4]);
  const untouched = sheet([5]);
  const input = { editable: true, sheets: [original, untouched] };
  const result = recalculateWorkbook(input);
  assert.notEqual(result, input);
  assert.equal(result.sheets[1], untouched);
  const updated = result.sheets[0];
  assert.notEqual(updated.cells[0], original.cells[0]);
  assert.equal(updated.cells[0][0], original.cells[0][0]);
  assert.equal(updated.cells[1], original.cells[1]);
  assert.equal(recalculateWorkbook(result), result);
});

test("long forward chains resolve without overflowing the call stack", () => {
  const cells = Array.from({ length: 10000 }, (_, index) =>
    [index === 9999 ? createCell(1) : cellFromInput("=A" + (index + 2) + "+1")]);
  const result = recalculateWorkbook({ editable: true, sheets: [{ cells }] });
  assert.equal(result.sheets[0].cells[0][0].value, 10000);
});
