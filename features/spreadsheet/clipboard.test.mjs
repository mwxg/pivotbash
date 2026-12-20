import assert from "node:assert/strict";
import test from "node:test";
import { createClipboardPayload, readClipboardCells, writeClipboardCells } from "./clipboard.ts";
import { cellBounds } from "./ranges.ts";
import { cellFromInput } from "./workbook.ts";

const format = "application/x-pivotbash-cells+json";
const block = [["=A1+1", "Apple"], ["42", ""]].map(row => row.map(cellFromInput));
const bounds = cellBounds({ rowIndex: 4, columnIndex: 3 }, { rowIndex: 3, columnIndex: 2 });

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
