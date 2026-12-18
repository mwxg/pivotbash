import { createCell, parseCellInput, type Cell } from "./workbook";

const cellFormat = "application/x-pivotbash-cells+json";

function isCell(data: unknown): data is Cell {
  if (typeof data !== "object" || data === null || !("value" in data) || !("alignment" in data)) return false;

  const { value, alignment } = data;
  return (
    (value === null || typeof value === "string" || typeof value === "boolean" ||
      (typeof value === "number" && Number.isFinite(value))) &&
    (alignment === "left" || alignment === "center" || alignment === "right")
  );
}

function readCellFormat(data: string): Cell[][] | null {
  if (!data) return null;

  try {
    const block: unknown = JSON.parse(data);
    if (!Array.isArray(block) || !Array.isArray(block[0]) || block[0].length === 0) return null;

    const width = block[0].length;
    return block.every((row) => Array.isArray(row) && row.length === width && row.every(isCell))
      ? block
      : null;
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

export function copyCells(clipboard: DataTransfer, block: Cell[][]) {
  const table = document.createElement("table");
  const textRows = block.map((row) => {
    const tableRow = table.insertRow();
    return row.map(({ value }) => {
      const text = value === null ? "" : String(value);
      tableRow.insertCell().textContent = text;
      return text;
    }).join("\t");
  });

  clipboard.setData("text/plain", textRows.join("\n"));
  clipboard.setData("text/html", table.outerHTML);
  clipboard.setData(cellFormat, JSON.stringify(block));
}

export function readClipboardCells(clipboard: DataTransfer): Cell[][] | null {
  const block = readCellFormat(clipboard.getData(cellFormat)) ?? readTable(clipboard.getData("text/html"));
  if (block) return block;

  return clipboard.types.includes("text/plain")
    ? [[createCell(parseCellInput(clipboard.getData("text/plain")))]]
    : null;
}
