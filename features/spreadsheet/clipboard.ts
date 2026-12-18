import { createCell, parseCellInput, type Cell } from "./workbook";

const cellFormat = "application/x-pivotbash-cells+json";

export type CellClipboard =
  | { kind: "copy"; block: Cell[][] }
  | { kind: "cut"; block: Cell[][]; cutId: string };

function isCell(data: unknown): data is Cell {
  if (typeof data !== "object" || data === null || !("value" in data) || !("alignment" in data)) return false;

  const { value, alignment } = data;
  return (
    (value === null || typeof value === "string" || typeof value === "boolean" ||
      (typeof value === "number" && Number.isFinite(value))) &&
    (alignment === "left" || alignment === "center" || alignment === "right")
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

function readTable(html: string): Cell[][] | null {
  if (!html) return null;

  const template = document.createElement("template");
  template.innerHTML = html;
  const table = template.content.querySelector("table");
  if (!table || table.querySelector("table")) return null;

  const rows = Array.from(table.rows);
  const width = rows[0]?.cells.length ?? 0;
  if (!width || rows.some((row) => row.cells.length !== width ||
    Array.from(row.cells).some((cell) => cell.rowSpan !== 1 || cell.colSpan !== 1),
  )) return null;

  return rows.map((row) => Array.from(row.cells, (cell) => createCell(parseCellInput(cell.textContent ?? ""))));
}

export function writeClipboardCells(clipboard: DataTransfer, payload: CellClipboard) {
  const table = document.createElement("table");
  const textRows = payload.block.map((row) => {
    const tableRow = table.insertRow();
    return row.map(({ value }) => {
      const text = value === null ? "" : String(value);
      tableRow.insertCell().textContent = text;
      return text;
    }).join("\t");
  });

  clipboard.setData("text/plain", textRows.join("\n"));
  clipboard.setData("text/html", table.outerHTML);
  clipboard.setData(cellFormat, JSON.stringify(payload));
}

export function readClipboardCells(clipboard: DataTransfer): CellClipboard | null {
  const payload = readCellFormat(clipboard.getData(cellFormat));
  if (payload) return payload;

  const block = readTable(clipboard.getData("text/html"));
  if (block) return { kind: "copy", block };

  return clipboard.types.includes("text/plain")
    ? { kind: "copy", block: [[createCell(parseCellInput(clipboard.getData("text/plain")))]] }
    : null;
}
