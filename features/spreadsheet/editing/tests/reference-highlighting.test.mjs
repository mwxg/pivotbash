import assert from "node:assert/strict";
import test from "node:test";
import { referenceSpans } from "../reference-highlighting.ts";

const addresses = draft => referenceSpans(draft).map(({ start, end }) => draft.slice(start, end));

test("extract exact spans and normalize reversed ranges with locks and whitespace", () => {
  const draft = "=SUM($AA$10 : b2, C$4)";
  assert.deepEqual(addresses(draft), ["$AA$10 : b2", "C$4"]);
  assert.deepEqual(referenceSpans(draft)[0].bounds,
    { firstRow: 1, lastRow: 9, firstColumn: 1, lastColumn: 26 });
});

test("unfinished operands and ranges leave other valid references visible", () => {
  assert.deepEqual(addresses("=SUM(A1:"), ["A1"]);
  assert.deepEqual(addresses("=SUM(A1:A5,B"), ["A1:A5"]);
  assert.deepEqual(addresses("=A1+$B$+MAX(C2,D3:E4)+"), ["A1", "C2", "D3:E4"]);
  assert.deepEqual(addresses("=A1:B2+C3:D4"), ["A1:B2", "C3:D4"]);
});

test("ignore non-formulas, malformed words, function names, errors and scientific notation", () => {
  assert.deepEqual(addresses("A1+B2"), []);
  assert.deepEqual(addresses('=LOG10 (B2)+1E10+2.5e-3+#REF!+A0+1A2+_B2+$$C2+"D3"+E4'), ["B2", "E4"]);
});
