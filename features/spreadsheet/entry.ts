import type { Cell, CellPosition, Sheet } from "./workbook";
import { cellFromInput, createCell } from "./cell.ts";
import { translateFormula } from "./formulas/translate.ts";
import type { CellBounds } from "./ranges";

type EntryKey = Pick<KeyboardEvent, "key" | "ctrlKey" | "shiftKey" | "altKey" | "metaKey">;

export function isEntryShortcut(event: EntryKey) {
  return event.key === "Enter" && event.ctrlKey && !event.shiftKey && !event.altKey && !event.metaKey;
}

export function entryFromInput(draft: string): Cell {
  if (/^(true|false)$/i.test(draft)) return createCell(draft.toLowerCase() === "true");
  return cellFromInput(draft);
}

export function entryBlock(sheet: Sheet, bounds: CellBounds, source: CellPosition, entry: Cell): Cell[][] | null {
  const { firstRow, lastRow, firstColumn, lastColumn } = bounds;
  if (![firstRow, lastRow, firstColumn, lastColumn].every(Number.isSafeInteger) ||
      firstRow < 0 || firstColumn < 0 || lastRow >= sheet.cells.length ||
      source.rowIndex < firstRow || source.rowIndex > lastRow ||
      source.columnIndex < firstColumn || source.columnIndex > lastColumn ||
      !sheet.cells[source.rowIndex]?.[source.columnIndex]) return null;

  const limits = { rowCount: sheet.cells.length, columnCount: sheet.cells[0].length };
  const block: Cell[][] = [];
  for (let rowIndex = firstRow; rowIndex <= lastRow; rowIndex++) {
    const row = sheet.cells[rowIndex];
    if (!row?.[lastColumn]) return null;
    const cells: Cell[] = [];
    for (let columnIndex = firstColumn; columnIndex <= lastColumn; columnIndex++) {
      const formula = entry.formula === null ? null :
        translateFormula(entry.formula, source, { rowIndex, columnIndex }, limits);
      cells.push({ ...row[columnIndex], value: formula === null ? entry.value : null, formula });
    }
    block.push(cells);
  }
  return block;
}
