import assert from "node:assert/strict";
import test from "node:test";
import { evaluateFormula } from "../evaluator.ts";
import { parseFormula } from "../parser.ts";
import { translateFormula } from "../translate.ts";

const a1 = { rowIndex: 0, columnIndex: 0 };
const b1 = { rowIndex: 0, columnIndex: 1 };
const c3 = { rowIndex: 2, columnIndex: 2 };
const e6 = { rowIndex: 5, columnIndex: 4 };
const bounds = { rowCount: 50, columnCount: 26 };

test("diagonal translation respects each lock and reverses without losing locks", () => {
  const original = "=A1+$A1+A$1+$A$1";
  const moved = translateFormula(original, c3, e6);
  assert.equal(moved, "=C4+$A4+C$1+$A$1");
  assert.equal(translateFormula(moved, e6, c3), original);
});

test("horizontal translation handles column label changes beyond Z", () => {
  assert.equal(translateFormula("=Z1+AA1+AZ1", a1, b1), "=AA1+AB1+BA1");
});

test("vertical translation preserves repeated references, formatting and error literals", () => {
  const below = { rowIndex: 1, columnIndex: 0 };
  assert.equal(translateFormula("= (a9 + A9) * 1.50e-3% + #N/A ", a1, below),
    "= (A10 + A10) * 1.50e-3% + #N/A ");
});

test("invalid coordinates break only the affected references", () => {
  const moved = translateFormula("=A1+B1+$C$1", b1, a1);
  assert.equal(moved, "=#REF!+A1+$C$1");
  assert.deepEqual(evaluateFormula(parseFormula(moved), { bounds, resolveReference: () => 1 }),
    { kind: "error", code: "#REF!" });
  assert.equal(translateFormula(moved, a1, b1), "=#REF!+B1+$C$1");
  assert.equal(translateFormula("=C1+C$1", c3, a1), "=#REF!+A$1");
});

test("sheet limits apply after translation and respect locked axes", () => {
  assert.equal(translateFormula("=X47+Z47+X50+$Z$50", c3, e6, bounds),
    "=Z50+#REF!+#REF!+$Z$50");
});

test("zero movement, constants, unsupported syntax and malformed formulas stay intact", () => {
  assert.equal(translateFormula("= a1 + b1", a1, a1), "= a1 + b1");
  for (const source of ["A1", "=10+20", "=A1+", "=(A1", "=A1 B1", "=A1+B0", '=A1+"B1"', "=SUM(A1:B2)"]) {
    assert.equal(translateFormula(source, a1, b1), source);
  }
});
