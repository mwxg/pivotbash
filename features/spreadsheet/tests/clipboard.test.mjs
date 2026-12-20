import assert from "node:assert/strict";
import test from "node:test";
import { createClipboardPayload, preparePasteBlock, readClipboardCells, writeClipboardCells } from "../clipboard.ts";
import { cellBounds } from "../ranges.ts";
import { cellFromInput, createSheet, pasteCells } from "../workbook.ts";

const format = "application/x-pivotbash-cells+json";
const block = [["=A1+1", "Apple"], ["42", ""]].map(row => row.map(cellFromInput));
const bounds = cellBounds({ rowIndex: 4, columnIndex: 3 }, { rowIndex: 3, columnIndex: 2 });

function paste(book, payload, rowIndex, columnIndex) {
  const cells = preparePasteBlock(payload, { rowIndex, columnIndex }, book.sheets[0]);
  return pasteCells(book, 0, rowIndex, columnIndex, cells);
}

test("overlapping and repeated copies translate from the original snapshot and recalculate together", () => {
  const sheet = createSheet(4, 4);
  const original = pasteCells({ editable: true, sheets: [sheet] }, 0, 0, 0, [
    ["2", "=A1*3"], ["4", "=B1+A2"],
  ].map(row => row.map(cellFromInput)));
  const copied = original.sheets[0].cells.slice(0, 2).map(row => row.slice(0, 2));
  const payload = { kind: "copy", source: { rowIndex: 0, columnIndex: 0 }, block: copied };
  const snapshot = structuredClone(payload);
  const first = paste(original, payload, 1, 1);
  const second = paste(first, payload, 2, 2);
  assert.equal(first.sheets[0].cells[2][2].formula, "=C2+B3");
  assert.equal(second.sheets[0].cells[3][3].formula, "=D3+C4");
  assert.equal(second.sheets[0].cells[3][3].value, 10);
  assert.deepEqual(payload, snapshot);
});

test("a diagonal copy preserves mixed locks, formatting, plain text and malformed formulas", () => {
  const cell = { ...cellFromInput("=A1+$A1+A$1+$A$1"), alignment: "center", value: 99 };
  const cells = [[cell, cellFromInput("Apple"), cellFromInput("=A1+")]];
  const payload = { kind: "copy", source: { rowIndex: 0, columnIndex: 1 }, block: cells };
  const result = paste({ editable: true, sheets: [createSheet(2, 5)] }, payload, 1, 2);
  const row = result.sheets[0].cells[1];
  assert.deepEqual(row[2], { formula: "=B2+$A2+B$1+$A$1", alignment: "center", value: 0 });
  assert.deepEqual(row[3], cells[0][1]);
  assert.equal(row[4].formula, "=A1+");
});

test("a valid paste can move a reference outside the destination worksheet", () => {
  const payload = { kind: "copy", source: { rowIndex: 0, columnIndex: 0 }, block: [[cellFromInput("=B1+#N/A")]] };
  const result = paste({ editable: true, sheets: [createSheet(1, 2)] }, payload, 0, 1);
  const cell = result.sheets[0].cells[0][1];
  assert.equal(cell.formula, "=#REF!+#N/A");
  assert.deepEqual(cell.value, { kind: "error", code: "#REF!" });
});

test("cuts, source-free copies and same-position copies keep the formula source", () => {
  const sheet = createSheet(6, 5);
  const source = { rowIndex: 3, columnIndex: 2 };
  const target = { rowIndex: 1, columnIndex: 0 };
  assert.deepEqual(preparePasteBlock({ kind: "cut", block, source, cutId: "id" }, target, sheet), block);
  assert.deepEqual(preparePasteBlock({ kind: "copy", block }, target, sheet), block);
  assert.deepEqual(preparePasteBlock({ kind: "copy", block, source }, source, sheet), block);
});

function clipboard(data = {}) {
  return {
    get types() { return Object.keys(data); },
    getData: type => data[type] ?? "",
    setData: (type, value) => { data[type] = value; },
  };
}

test("keyboard and Ribbon formats carry the top-left source for reverse selections", () => {
  // simulate the table dataset used by the browser's HTML clipboard path
  const table = { dataset: {}, insertRow: () => ({ insertCell: () => ({}) }), querySelector: () => null };
  const original = globalThis.document;
  try {
    globalThis.document = { createElement: tag => tag === "table"
      ? table : { content: { querySelector: () => table } } };
    for (const kind of ["copy", "cut"]) {
      const payload = createClipboardPayload(kind, block, bounds);
      assert.deepEqual(payload.source, { rowIndex: 3, columnIndex: 2 });
      if (kind === "cut") assert.ok(payload.cutId);
      const transfer = clipboard();
      writeClipboardCells(transfer, payload);
      assert.deepEqual(readClipboardCells(transfer), payload);
      assert.deepEqual(readClipboardCells(clipboard({ "text/html": "<table></table>" })), payload);
      assert.equal(transfer.getData("text/plain"), "=A1+1\tApple\n42\t");
    }
  } finally {
    if (original === undefined) delete globalThis.document;
    else globalThis.document = original;
  }
});

test("legacy blocks, legacy cuts and external text work without source coordinates", () => {
  const copy = { kind: "copy", block };
  const cut = { kind: "cut", block, cutId: "old-cut" };
  for (const payload of [block, copy, cut]) {
    assert.deepEqual(readClipboardCells(clipboard({ [format]: JSON.stringify(payload) })), payload === cut ? cut : copy);
  }
  assert.deepEqual(readClipboardCells(clipboard({ "text/plain": "=A1+1\tApple\n42\t" })), copy);
});

test("invalid source coordinates are discarded without losing valid cells", () => {
  for (const source of [null, {}, { rowIndex: "1", columnIndex: 0 }, { rowIndex: -1, columnIndex: 0 },
    { rowIndex: 1, columnIndex: 0.5 }, { rowIndex: 0, columnIndex: Number.MAX_SAFE_INTEGER }]) {
    const transfer = clipboard({ [format]: JSON.stringify({ kind: "copy", block, source }) });
    assert.deepEqual(readClipboardCells(transfer), { kind: "copy", block });
  }
});
