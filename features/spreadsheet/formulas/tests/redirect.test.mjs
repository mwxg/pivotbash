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

test("same-location moves, invalid formulas and unsupported syntax remain unchanged", () => {
  assert.equal(move("=a1 + B2", "A1:B2", "A1"), "=a1 + B2");
  for (const source of ["A1", "=A1+", "=(A1", "=A1+B0", "=SUM(A1:B2)", "=10+20"]) {
    assert.equal(move(source, "A1", "D5"), source);
  }
});
