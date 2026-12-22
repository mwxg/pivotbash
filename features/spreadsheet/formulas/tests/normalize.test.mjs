import assert from "node:assert/strict";
import test from "node:test";
import { normalizeFormula } from "../normalize.ts";

test("capitalizes all four reference styles and multi-letter columns", () => {
  assert.equal(normalizeFormula("=a1+$b2+c$3+$d$4"), "=A1+$B2+C$3+$D$4");
  assert.equal(normalizeFormula("=ab12+c$4+XaZ9"), "=AB12+C$4+XAZ9");
});

test("preserves whitespace, operators and the original numeric spelling", () => {
  assert.equal(normalizeFormula("=  (a1 +\te3) * 1.20e-03%  "), "=  (A1 +\tE3) * 1.20e-03%  ");
  assert.equal(normalizeFormula("=1e2+.50"), "=1e2+.50");
});

test("normalizing a second time leaves the result unchanged", () => {
  const result = normalizeFormula("=a1*a1-$a$1");
  assert.equal(result, "=A1*A1-$A$1");
  assert.equal(normalizeFormula(result), result);
});

test("normalizes nested calls and locked endpoints without reformatting arguments", () => {
  assert.equal(normalizeFormula("=sum(a1:b2)"), "=SUM(A1:B2)");
  const source = "=  Average( sum ($a1 : b$2, 1.20e-03),\tlog10(c3) )";
  const expected = "=  AVERAGE( SUM ($A1 : B$2, 1.20e-03),\tLOG10(C3) )";
  assert.equal(normalizeFormula(source), expected);
  assert.equal(normalizeFormula(expected), expected);
});

test("leaves plain text and untokenizable formulas intact", () => {
  assert.equal(normalizeFormula('=a1+"b2"'), '=A1+"b2"');
  for (const source of ["", "a1", "=a1+b0", '=a1+"b2', "=sum(a1:b0)"]) {
    assert.equal(normalizeFormula(source), source);
  }
});
