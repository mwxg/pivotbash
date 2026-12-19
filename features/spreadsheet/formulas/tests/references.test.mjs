import assert from "node:assert/strict";
import test from "node:test";
import { formatReference, parseReference, translateReference } from "../references.ts";

test("A1 references use zero-based coordinates and normalize case", () => {
  assert.deepEqual(parseReference("$ab15"), {
    columnIndex: 27, rowIndex: 14, absoluteColumn: true, absoluteRow: false,
  });
  for (const text of ["A1", "Z9", "AA10", "$AZ$100", "ZZ1", "AAA$2"]) {
    assert.equal(formatReference(parseReference(text.toLowerCase())), text);
  }
});

test("reject malformed and unsafe coordinates", () => {
  for (const text of ["", "A", "1", "A0", "B01", "A-1", "$$A1", "A1$", "A1:B2",
    " A1", "=A1", "A1+1", "ZZZZZZZZZZZZ1", "B9007199254740992"]) {
    assert.equal(parseReference(text), null, text);
  }
});

test("copying C3 to E6 shifts only unlocked axes", () => {
  for (const [input, expected] of [
    ["A1", "C4"], ["$A1", "$A4"], ["A$1", "C$1"], ["$A$1", "$A$1"],
  ]) {
    const source = parseReference(input);
    const moved = translateReference(source, 3, 2);
    assert.equal(formatReference(moved), expected);
    assert.equal(formatReference(source), input);
    assert.deepEqual(translateReference(moved, -3, -2), source);
  }
});

test("translation respects sheet boundaries after applying locks", () => {
  const bounds = { rowCount: 50, columnCount: 26 };
  for (const [text, row, column] of [["A1", -1, 0], ["A1", 0, -1], ["Z50", 1, 0], ["Z50", 0, 1]]) {
    assert.deepEqual(translateReference(parseReference(text), row, column, bounds),
      { kind: "error", code: "#REF!" });
  }
  const locked = parseReference("$Z$50");
  assert.deepEqual(translateReference(locked, 1, 1, bounds), locked);
});
