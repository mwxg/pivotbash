import assert from "node:assert/strict";
import test from "node:test";
import { cellFromInput, initializeWorkbook, updateCell } from "../../../workbook.ts";
import { formulaError } from "../../errors.ts";
import { evaluateFormula } from "../../evaluator.ts";
import { parseFormula } from "../../parser.ts";

function evaluate(source, cells = []) {
  return evaluateFormula(parseFormula(source), {
    bounds: { rowCount: cells.length, columnCount: cells[0]?.length ?? 0 },
    resolveReference: ({ rowIndex, columnIndex }) => cells[rowIndex]?.[columnIndex],
  });
}

test("SUM combines reversed locked rectangles, repeated cells, expressions and nested calls", () => {
  const cells = [[1, 2], [3, 4]];
  assert.equal(evaluate("=sum($B2:A$1,A1,A1,-0.5)", cells), 11.5);
  assert.equal(evaluate("=SUM(SUM(A1:A2),SUM(B1:B2),A1*2)*3", cells), 36);
  assert.equal(evaluate("=SUM(1,2,-3,50%)"), 0.5);
});

test("SUM skips referenced text, blanks and booleans but includes arithmetic results", () => {
  const cells = [[null, "42", true, false, "abc", 0, -5]];
  assert.equal(evaluate("=SUM(A1:E1)", cells), 0);
  assert.equal(evaluate("=SUM(A1:G1,B1,C1)", cells), -5);
  assert.equal(evaluate("=SUM(B1*1,C1+0)", cells), 43);
});

test("SUM enforces the argument count independently of range size", () => {
  assert.deepEqual(evaluate("=SUM()"), formulaError("#VALUE!"));
  assert.equal(evaluate("=SUM(" + Array(255).fill(1).join(",") + ")"), 255);
  assert.deepEqual(evaluate("=SUM(" + Array(256).fill(1).join(",") + ")"), formulaError("#VALUE!"));
  assert.equal(evaluate("=SUM(A1:A256)", Array.from({ length: 256 }, () => [1])), 256);
});

test("SUM propagates invalid references, nested errors and overflow", () => {
  for (const [source, code] of [
    ["=SUM(A1)", "#REF!"], ["=SUM(1/0)", "#DIV/0!"], ["=SUM(UNKNOWN())", "#NAME?"],
    ["=SUM(1e308,1e308)", "#NUM!"], ["=SUM(#VALUE!,#REF!)", "#VALUE!"],
  ]) assert.deepEqual(evaluate(source), formulaError(code), source);
});

test("SUM stops reading both the range and remaining arguments after the first error", () => {
  const error = formulaError("#N/A");
  const result = evaluateFormula(parseFormula("=SUM(A1:B1,C1)"), {
    bounds: { rowCount: 1, columnCount: 3 },
    resolveReference: ({ columnIndex }) => {
      assert.equal(columnIndex, 0);
      return error;
    },
  });
  assert.deepEqual(result, error);
});

test("editing inputs recalculates formula cells, their sum and downstream arithmetic", () => {
  const cells = [["10", "=A1*2"], ["20", "=A2*2"], ["30", "=A3*2"], ["=B4*10%", "=sum(b1:b3)"]]
    .map(row => row.map(value => cellFromInput(value)));
  const original = initializeWorkbook({ editable: true, sheets: [{ cells }] });
  const edited = updateCell(original, 0, 1, 0, 50);
  assert.deepEqual(original.sheets[0].cells[3].map(cell => cell.value), [12, 120]);
  assert.deepEqual(edited.sheets[0].cells[3].map(cell => cell.value), [18, 180]);
  assert.equal(edited.sheets[0].cells[3][1].formula, "=SUM(B1:B3)");
});
