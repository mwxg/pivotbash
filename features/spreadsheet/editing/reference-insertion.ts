import type { CellPosition } from "../cell";
import { formatReference, type CellReference } from "../formulas/references.ts";
import { parseFormula } from "../formulas/parser.ts";
import { tokenizeFormula } from "../formulas/tokenizer.ts";
import { FormulaSyntaxError } from "../formulas/types.ts";
import { cellBounds } from "../ranges.ts";
import type { ReferenceInsertion, TextSelection } from "./types";

export function canInsertReference(draft: string, { start, end }: TextSelection): boolean {
  if (!draft.startsWith("=") || !Number.isInteger(start) || !Number.isInteger(end) ||
      start < 1 || end < start || end > draft.length) return false;

  const before = draft.slice(0, start);
  const after = draft.slice(end).trimStart();
  // Do not join the inserted address to another operand or split a token.
  if (after && !"+-*/^%),:=<>".includes(after[0])) return false;
  if (start === end && ["<=", ">=", "<>"].includes(draft.slice(start - 1, start + 1))) return false;
  if (after.startsWith(":") && before.trimEnd().endsWith(":")) return false;

  try {
    // Probe the prefix with a temporary reference and close unfinished groups.
    // The suffix may still be under construction and is left untouched.
    const tokens = tokenizeFormula(before);
    let depth = 0;
    for (const token of tokens) {
      if (token.type !== "symbol") continue;
      if (token.symbol === "(") depth++;
      if (token.symbol === ")") depth--;
      if (depth < 0) return false;
    }
    parseFormula(before + "A1" + ")".repeat(depth));
    return true;
  } catch (error) {
    if (error instanceof FormulaSyntaxError) return false;
    throw error;
  }
}

function validPosition({ rowIndex, columnIndex }: CellPosition): boolean {
  return rowIndex >= 0 && columnIndex >= 0 &&
    Number.isSafeInteger(rowIndex + 1) && Number.isSafeInteger(columnIndex + 1);
}

// Pass the previous referenceSpan as the selection to replace an in-progress reference.
export function insertReference(
  draft: string,
  selection: TextSelection,
  anchor: CellPosition,
  extent: CellPosition = anchor,
  locks?: Pick<CellReference, "absoluteColumn" | "absoluteRow"> | null,
): ReferenceInsertion | null {
  if (!validPosition(anchor) || !validPosition(extent) || !canInsertReference(draft, selection)) return null;
  const { start, end } = selection;
  const before = draft.slice(0, start);
  const after = draft.slice(end);
  const addressAt = (rowIndex: number, columnIndex: number) => formatReference({
    rowIndex, columnIndex,
    absoluteRow: locks?.absoluteRow ?? false,
    absoluteColumn: locks?.absoluteColumn ?? false,
  });
  let address: string;
  if (before.trimEnd().endsWith(":") || after.trimStart().startsWith(":")) {
    // An existing colon needs only the moving endpoint, even during a drag.
    address = addressAt(extent.rowIndex, extent.columnIndex);
  } else {
    const bounds = cellBounds(anchor, extent);
    address = addressAt(bounds.firstRow, bounds.firstColumn);
    if (bounds.firstRow !== bounds.lastRow || bounds.firstColumn !== bounds.lastColumn) {
      address += ":" + addressAt(bounds.lastRow, bounds.lastColumn);
    }
  }
  const caret = start + address.length;
  return { draft: before + address + after, caret, referenceSpan: { start, end: caret } };
}
