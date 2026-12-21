import type { Cell, CellPosition } from "../cell";
import { formatReference, translateReference, type CellReference, type SheetBounds } from "./references.ts";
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

  function translate(reference: CellReference) {
    const translated = translateReference(reference, rowOffset, columnOffset, bounds);
    return "code" in translated ? translated.code : formatReference(translated);
  }

  return rewriteReferences(formula, translate, {
    range(start, end) {
      const left = translate(start);
      const right = translate(end);
      return left === "#REF!" || right === "#REF!" ? "#REF!" : [left, right];
    },
  });
}

export function translateCopiedCells(
  block: Cell[][],
  source: CellPosition,
  destination: CellPosition,
  bounds: SheetBounds,
): Cell[][] {
  // Every cell in a rectangle moves by the same offset as its top-left corner.
  return block.map(row => row.map(cell => {
    if (cell.formula === null) return cell;
    const formula = translateFormula(cell.formula, source, destination, bounds);
    return formula === cell.formula ? cell : { ...cell, formula, value: null };
  }));
}
