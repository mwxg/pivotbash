import type { CellPosition } from "../cell";
import { formatReference, translateReference, type SheetBounds } from "./references.ts";
import { rewriteReferences } from "./rewrite.ts";

export function translateFormula(
  formula: string,
  source: CellPosition,
  destination: CellPosition,
  bounds?: SheetBounds,
): string {
  const rowOffset = destination.rowIndex - source.rowIndex;
  const columnOffset = destination.columnIndex - source.columnIndex;
  if (rowOffset === 0 && columnOffset === 0) return formula;

  return rewriteReferences(formula, reference => {
    const translated = translateReference(reference, rowOffset, columnOffset, bounds);
    return "code" in translated ? translated.code : formatReference(translated);
  }, { requireValidFormula: true });
}
