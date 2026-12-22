import assert from "node:assert/strict";
import test from "node:test";
import { lockPointReference, pointReference, resumeEditing } from "../point.ts";
import { referenceOutlines, referenceSpans, worksheetReferences } from "../reference-highlighting.ts";

test("F4 preserves worksheet colors and F2 removes only the active emphasis", () => {
  const edit = { mode: "enter", rowIndex: 4, columnIndex: 4, draft: "=SUM(A1:A3," };
  const end = edit.draft.length;
  const pointed = pointReference(edit, { start: end, end },
    { rowIndex: 0, columnIndex: 1 }, { rowIndex: 2, columnIndex: 1 });
  const original = worksheetReferences(pointed, 5, 5);
  assert.deepEqual(original.map(item => item.active), [true, false]);
  let current = pointed;
  for (let i = 0; i < 4; i++) {
    current = lockPointReference(current);
    assert.deepEqual(worksheetReferences(current, 5, 5), original);
  }
  const text = resumeEditing(current, current.draft, "edit");
  const outlines = worksheetReferences(text, 5, 5);
  assert.deepEqual(outlines.map(item => item.active), [false, false]);
  assert.deepEqual(outlines.map(item => item.color), ["var(--formula-reference-1)", "var(--formula-reference-2)"]);
});

test("F4 variants and reversed ranges share an outline, including active duplicates", () => {
  const draft = "=SUM(B2:A1,A1:B2)+A1+$A$1+A$1+$A1";
  const outlines = referenceOutlines(draft, { start: draft.length - 3, end: draft.length });
  assert.deepEqual(outlines.map(item => [item.color, item.active]), [
    ["var(--formula-reference-1)", false], ["var(--formula-reference-2)", true],
  ]);
});

test("pointing at a typed range endpoint activates the entire range", () => {
  const draft = "=SUM(A1,B2 : C3";
  const outlines = referenceOutlines(draft, { start: draft.length - 2, end: draft.length });
  assert.deepEqual(outlines.map(item => item.active), [false, true]);
});

test("palette wraps after eight distinct bounds in source order", () => {
  const colors = referenceOutlines("=B1+A1+B1+C1+D1+E1+F1+G1+H1+I1").map(item => item.color);
  assert.equal(new Set(colors.slice(0, 8)).size, 8);
  assert.equal(colors[8], colors[0]);
});

const addresses = draft => referenceSpans(draft).map(({ start, end }) => draft.slice(start, end));

test("clip extreme references without adding borders at the worksheet edge", () => {
  assert.deepEqual(worksheetReferences(null, 4, 3), []);
  for (const mode of ["enter", "edit"]) {
    const edit = { mode, draft: "=SUM(A2:A99999999)+B2+Z1+A5+B3:Z4" };
    const refs = worksheetReferences(edit, 4, 3);
    assert.equal(refs.length, 3);
    assert.deepEqual(refs[0].bounds, { firstRow: 1, lastRow: 3, firstColumn: 0, lastColumn: 0 });
    assert.deepEqual(refs.map(ref => [ref.showBottom, ref.showRight]), [
      [false, true], [true, true], [true, false],
    ]);
    assert.equal(refs[2].bounds.lastColumn, 2);
    assert.equal(refs[0].active, false);
  }
});

test("the active range owns overlapping tints without hiding earlier outlines", () => {
  const draft = "=SUM(A1:C3,B2:D4";
  const point = { referenceSpan: { start: draft.indexOf("B2"), end: draft.length } };
  const refs = worksheetReferences({ mode: "point", draft, point }, 5, 5);
  assert.deepEqual(refs.map(item => item.active), [true, false]);
  assert.equal(refs[0].color, "var(--formula-reference-2)");
  assert.deepEqual(refs[0].fills, [refs[0].bounds]);
  assert.deepEqual(refs[1].fills, [
    { firstRow: 0, lastRow: 0, firstColumn: 0, lastColumn: 2 },
    { firstRow: 1, lastRow: 2, firstColumn: 0, lastColumn: 0 },
  ]);
});

test("earlier ranges can jointly cover a later tint while preserving its outline", () => {
  const edit = { mode: "edit", draft: "=SUM(A1:B4,C1:D4,B2:C3)" };
  const refs = worksheetReferences(edit, 4, 4);
  assert.equal(refs.length, 3);
  assert.deepEqual(refs[2].fills, []);
  assert.deepEqual(refs[2].bounds, { firstRow: 1, lastRow: 2, firstColumn: 1, lastColumn: 2 });
});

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
