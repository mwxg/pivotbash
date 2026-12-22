import assert from "node:assert/strict";
import test from "node:test";
import { parseRange } from "../../ranges.ts";
import { redirectMovedReferences } from "../redirect.ts";
import { parseReference } from "../references.ts";

function move(formula, source, destination) {
  return redirectMovedReferences(formula, parseRange(source), parseReference(destination));
}

test("all lock combinations follow the moved cell and retain their markers", () => {
  assert.equal(move("=A1+$A1+A$1+$A$1", "A1", "D5"), "=D5+$D5+D$5+$D$5");
});

test("cut redirects both sides of comparisons and leaves quoted addresses untouched", () => {
  assert.equal(move("=$A1>=B$1", "A1:B1", "C3"), "=$C3>=D$3");
  assert.equal(move('=A1<>"B1"', "A1:B1", "C3"), '=C3<>"B1"');
});

test("rectangular moves preserve positions within the block and leave neighboring cells alone", () => {
  assert.equal(move("=B2+C2+B3+C3+A2+D3+B1+C4", "B2:C3", "Z9"),
    "=Z9+AA9+Z10+AA10+A2+D3+B1+C4");
  assert.equal(move("=$AA10+Z$9", "Z9:AA10", "B2"), "=$C3+B$2");
});

test("overlapping moves redirect each original reference exactly once", () => {
  assert.equal(move("=A1+B1+C1", "A1:B1", "B1"), "=B1+C1+#REF!");
  assert.equal(move("=A1+A2+A3", "A2:A3", "A1"), "=#REF!+A1+A2");
  assert.equal(move("=A1+B2+C2+B3+C3+D3", "A1:B2", "B2"), "=B2+C3+#REF!+#REF!+#REF!+D3");
});

test("overwritten targets become errors even with absolute locks or repeated references", () => {
  assert.equal(move("=A1+$C1+C$1+$C$1+C1+B1", "A1", "C1"),
    "=C1+#REF!+#REF!+#REF!+#REF!+B1");
});

test("unrelated references and surrounding formula text keep their original spelling", () => {
  assert.equal(move("= (a1 + b2) * 1.50e-3 + #REF!", "A1", "C4"),
    "= (C4 + b2) * 1.50e-3 + #REF!");
  assert.equal(move("=b2+$c$3", "A1", "D4"), "=b2+$c$3");
});

test("nested functions redirect contained rectangles and single references with locks intact", () => {
  assert.equal(move("=sum( MAX($C3 : B$2, $B$2), a1, 1.20e-3 ) + C3", "B2:D4", "F5"),
    "=sum( MAX($G6 : F$5, $F$5), a1, 1.20e-3 ) + G6");
  assert.equal(move("=AVERAGE(A1:B2,A1:A1)", "A1:B2", "Z9"), "=AVERAGE(Z9:AA10,Z9:Z9)");
});

test("partial source moves preserve endpoints and interior cells without skipping other arguments", () => {
  for (const cell of ["A1", "A5", "A10"]) {
    assert.equal(move(`=SUM(a1 : a10,${cell})`, cell, "D5"), "=SUM(a1 : a10,D5)");
  }
  assert.equal(move("=SUM(A1:C3,B2:C3)", "B2:D4", "F5"), "=SUM(A1:C3,F5:G6)");
});

test("fully overwritten ranges become one error and partial destination overlaps stay intact", () => {
  assert.equal(move("=SUM(A1:A5,$C5:C$2,C1:C10,C3,C4:C4)", "A1:A5", "C1"),
    "=SUM(C1:C5,#REF!,C1:C10,#REF!,#REF!)");
});

test("overlapping cuts prioritize the original source and never redirect a range twice", () => {
  assert.equal(move("=SUM(A1:A3,B1:B3,C1:C3,B1:C3)", "A1:B3", "B1"),
    "=SUM(B1:B3,C1:C3,#REF!,B1:C3)");
});

test("same-location moves, invalid formulas and unsupported syntax remain unchanged", () => {
  assert.equal(move("=a1 + B2", "A1:B2", "A1"), "=a1 + B2");
  for (const source of ["A1", "=A1+", "=(A1", "=A1+B0", "=SUM(A1:B2", "=SUM(A1:,A1)", "=10+20"]) {
    assert.equal(move(source, "A1", "D5"), source);
  }
});
