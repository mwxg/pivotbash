import type { CellPosition } from "../cell";
import type { CellBounds } from "../ranges";
import { formatReference } from "./references.ts";
import { rewriteReferences } from "./rewrite.ts";

// destination is the top-left cell of a move already checked against the sheet
export function redirectMovedReferences(
  formula: string,
  source: CellBounds,
  destination: CellPosition,
): string {
  const rowOffset = destination.rowIndex - source.firstRow;
  const columnOffset = destination.columnIndex - source.firstColumn;
  if (rowOffset === 0 && columnOffset === 0) return formula;

  return rewriteReferences(formula, reference => {
    const { rowIndex, columnIndex } = reference;
    // in an overlap, the original source cell moves before its address is overwritten
    if (rowIndex >= source.firstRow && rowIndex <= source.lastRow &&
        columnIndex >= source.firstColumn && columnIndex <= source.lastColumn) {
      return formatReference({
        ...reference,
        rowIndex: rowIndex + rowOffset,
        columnIndex: columnIndex + columnOffset,
      });
    }

    if (rowIndex >= destination.rowIndex && rowIndex <= source.lastRow + rowOffset &&
        columnIndex >= destination.columnIndex && columnIndex <= source.lastColumn + columnOffset) {
      return "#REF!";
    }
    return undefined;
  }, { requireValidFormula: true });
}
