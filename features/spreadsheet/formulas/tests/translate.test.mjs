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

test("nested function translation preserves spelling, separators and independent locks", () => {
  const original = "=sum( MAX($A1 : B$2, C3), 1.20e-3, $D$4:$E$5 ) + F6";
  assert.equal(translateFormula(original, c3, e6, bounds),
    "=sum( MAX($A4 : D$2, E6), 1.20e-3, $D$4:$E$5 ) + H9");
  assert.equal(translateFormula("=LOG10(A1)+COUNT(B2,A1)", a1, b1), "=LOG10(B1)+COUNT(C2,B1)");
});

test("running totals and reversed endpoints retain their written order", () => {
  assert.equal(translateFormula("=SUM($A$1:A1)", a1, { rowIndex: 3, columnIndex: 0 }), "=SUM($A$1:A4)");
  assert.equal(translateFormula("=AVERAGE(C4:A1,B2:B2)", a1, b1), "=AVERAGE(D4:B1,C2:C2)");
});

test("either invalid endpoint replaces only its range with a parseable reference error", () => {
  const moved = translateFormula("=SUM(A1 : B2, C1:D2, E1)", b1, a1, bounds);
  assert.equal(moved, "=SUM(#REF!, B1:C2, D1)");
  assert.deepEqual(evaluateFormula(parseFormula(moved), { bounds, resolveReference: assert.fail }),
    { kind: "error", code: "#REF!" });
  assert.equal(translateFormula(moved, a1, b1, bounds), "=SUM(#REF!, C1:D2, E1)");
  assert.equal(translateFormula("=MAX(A1:Z2,A1:B50,$Z$50:$Z$50)", c3, e6, bounds),
    "=MAX(#REF!,#REF!,$Z$50:$Z$50)");
});

test("zero movement, constants, unsupported syntax and malformed formulas stay intact", () => {
  assert.equal(translateFormula("= a1 + b1", a1, a1), "= a1 + b1");
  assert.equal(translateFormula('=A1+"B1"', a1, b1), '=B1+"B1"');
  for (const source of ["A1", "=10+20", "=A1+", "=(A1", "=A1 B1", "=A1+B0", '=A1+"B1', "=SUM(A1:B2", "=SUM(A1:)"]) {
    assert.equal(translateFormula(source, a1, b1), source);
  }
});
