import { isFormulaError } from "./formulas/errors.ts";
import { cellFromInput, displayCellValue, type Cell } from "./workbook.ts";

const cellFormat = "application/x-pivotbash-cells+json";

export type CellClipboard =
  | { kind: "copy"; block: Cell[][] }
  | { kind: "cut"; block: Cell[][]; cutId: string };

function isCell(data: unknown): data is Cell {
  if (typeof data !== "object" || data === null || !("value" in data) || !("alignment" in data)) return false;

  const { value, alignment } = data;
  // Older clipboard payloads predate formula support.
  if (!("formula" in data)) Object.assign(data, { formula: null });
  else if (data.formula !== null &&
    (typeof data.formula !== "string" || !data.formula.startsWith("="))) return false;
  return (
    (value === null || isFormulaError(value) || typeof value === "string" || typeof value === "boolean" ||
      (typeof value === "number" && Number.isFinite(value))) &&
    (alignment === "general" || alignment === "left" || alignment === "center" || alignment === "right")
  );
}

function readCellFormat(data: string): CellClipboard | null {
  if (!data) return null;

  try {
    const payload: unknown = JSON.parse(data);
    const block = typeof payload === "object" && payload !== null && "block" in payload
      ? payload.block
      : payload;
    if (!Array.isArray(block) || !Array.isArray(block[0]) || block[0].length === 0) return null;

    const width = block[0].length;
    if (!block.every((row) => Array.isArray(row) && row.length === width && row.every(isCell))) return null;

    if (typeof payload === "object" && payload !== null &&
      "kind" in payload && payload.kind === "cut" && "cutId" in payload && typeof payload.cutId === "string") {
      return { kind: "cut", block, cutId: payload.cutId };
    }

    return { kind: "copy", block };
  } catch {
    return null;
  }
}

function readTable(html: string): CellClipboard | null {
  if (!html) return null;

  const template = document.createElement("template");
  template.innerHTML = html;
  const table = template.content.querySelector("table");
  if (!table || table.querySelector("table")) return null;

  // native paste and the async Clipboard API can both read HTML tables
  const payload = readCellFormat(table.dataset.pivotbash ?? "");
  if (payload) return payload;

  const rows = Array.from(table.rows);
  const width = rows[0]?.cells.length ?? 0;
  if (!width || rows.some((row) => row.cells.length !== width ||
    Array.from(row.cells).some((cell) => cell.rowSpan !== 1 || cell.colSpan !== 1),
  )) return null;

  const block = rows.map((row) => Array.from(row.cells, (cell) => cellFromInput(cell.textContent ?? "")));
  return { kind: "copy", block };
}

function serializeCells(payload: CellClipboard) {
  const table = document.createElement("table");
  const json = JSON.stringify(payload);
  table.dataset.pivotbash = json;
  const textRows = payload.block.map((row) => {
    const tableRow = table.insertRow();
    return row.map((cell) => {
      const text = displayCellValue(cell);
      tableRow.insertCell().textContent = text;
      return text;
    }).join("\t");
  });

  return { text: textRows.join("\n"), html: table.outerHTML, json };
}

function readText(text: string): CellClipboard {
  const rows = text.replace(/\r\n?/g, "\n").replace(/\n$/, "").split("\n");
  const block = rows.map((row) => row.split("\t").map(cellFromInput));
  return { kind: "copy", block };
}

export function writeClipboardCells(clipboard: DataTransfer, payload: CellClipboard) {
  const { text, html, json } = serializeCells(payload);
  clipboard.setData("text/plain", text);
  clipboard.setData("text/html", html);
  clipboard.setData(cellFormat, json);
}

export function readClipboardCells(clipboard: DataTransfer): CellClipboard | null {
  const payload = readCellFormat(clipboard.getData(cellFormat));
  if (payload) return payload;

  const table = readTable(clipboard.getData("text/html"));
  if (table) return table;

  return clipboard.types.includes("text/plain")
    ? readText(clipboard.getData("text/plain"))
    : null;
}

export async function writeSystemClipboard(payload: CellClipboard) {
  const { text, html } = serializeCells(payload);
  if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") {
    // plain text alone cannot identify a cut source
    if (payload.kind === "cut") throw new Error("Rich clipboard unavailable");
    return navigator.clipboard.writeText(text);
  }
  await navigator.clipboard.write([new ClipboardItem({
    "text/plain": new Blob([text], { type: "text/plain" }),
    "text/html": new Blob([html], { type: "text/html" }),
  })]);
}

export async function readSystemClipboard(): Promise<CellClipboard | null> {
  if (!navigator.clipboard?.read) {
    const text = await navigator.clipboard.readText();
    return text ? readText(text) : null;
  }
  const [item] = await navigator.clipboard.read();
  if (!item) return null;
  if (item.types.includes("text/html")) {
    const table = readTable(await (await item.getType("text/html")).text());
    if (table) return table;
  }
  if (!item.types.includes("text/plain")) return null;
  return readText(await (await item.getType("text/plain")).text());
}
