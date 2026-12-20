import assert from "node:assert/strict";
import test from "node:test";
import { cellFromInput, initializeWorkbook } from "../../workbook.ts";
import { formulaError } from "../errors.ts";
import { evaluateFormula } from "../evaluator.ts";
import { parseFormula } from "../parser.ts";
import { tokenizeFormula } from "../tokenizer.ts";
import { FormulaSyntaxError } from "../types.ts";

const bounds = { rowCount: 1, columnCount: 1 };
const noReads = { bounds, resolveReference: assert.fail };

test("all supported error literals resolve without reading a cell", () => {
  for (const code of ["#DIV/0!", "#VALUE!", "#REF!", "#NAME?", "#NUM!", "#N/A", "#CIRC!"]) {
    const node = parseFormula("=" + code.toLowerCase());
    assert.deepEqual(node, { type: "error", code });
    assert.deepEqual(evaluateFormula(node, noReads), formulaError(code));
  }
});

test("error punctuation stays inside the token and offsets remain accurate", () => {
  assert.deepEqual(tokenizeFormula("= #DIV/0!/2"), [
    { type: "error", code: "#DIV/0!", start: 2, end: 9 },
    { type: "symbol", symbol: "/", start: 9, end: 10 },
    { type: "number", value: 2, start: 10, end: 11 },
  ]);
});

test("literal errors propagate through arithmetic in evaluation order", () => {
  for (const source of ["=#REF!*2", "=2+(-#REF!%)", "=#REF!+#N/A", "=A1+#REF!"]) {
    assert.deepEqual(evaluateFormula(parseFormula(source), { bounds, resolveReference: () => 3 }), formulaError("#REF!"));
  }
  assert.deepEqual(evaluateFormula(parseFormula("=1/0+#REF!"), noReads), formulaError("#DIV/0!"));
});

test("unknown, incomplete and adjacent literals remain syntax errors", () => {
  for (const source of ["=#UNKNOWN!", "=#REF", "=#REF!2", "=#N/A#REF!", "=#REF!+"]) {
    assert.throws(() => parseFormula(source), FormulaSyntaxError);
  }
});

test("recalculation preserves broken references and distinguishes plain text", () => {
  const row = ["=#REF!*2", "=a1+1", "#REF!", "=#REF!+b1"].map(cellFromInput);
  const book = initializeWorkbook({ editable: true, sheets: [{ cells: [row] }] });
  const [a, b, c, d] = book.sheets[0].cells[0];
  assert.equal(a.formula, "=#REF!*2");
  assert.equal(d.formula, "=#REF!+B1");
  for (const cell of [a, b, d]) assert.deepEqual(cell.value, formulaError("#REF!"));
  assert.equal(c.value, "#REF!");
});
