import type { CellPosition, CellValue } from "../cell";
import { cellBounds, type CellBounds } from "../ranges.ts";
import { formulaError, type FormulaError } from "./errors.ts";
import type { SheetBounds } from "./references";
import type { FormulaNode } from "./types";

type RangeNode = Extract<FormulaNode, { type: "range" }>;

function* iterateRange(bounds: CellBounds): Generator<CellPosition> {
  for (let rowIndex = bounds.firstRow; rowIndex <= bounds.lastRow; rowIndex++) {
    for (let columnIndex = bounds.firstColumn; columnIndex <= bounds.lastColumn; columnIndex++) {
      yield { rowIndex, columnIndex };
    }
  }
}

// validate the entire rectangle before exposing any positions to the caller
type ResolvedRange = Iterable<CellPosition> & { bounds: CellBounds };

export function resolveRange(range: RangeNode, sheet: SheetBounds): ResolvedRange | FormulaError {
  const bounds = cellBounds(range.start, range.end);
  if (bounds.firstRow < 0 || bounds.firstColumn < 0 ||
      bounds.lastRow >= sheet.rowCount || bounds.lastColumn >= sheet.columnCount) {
    return formulaError("#REF!");
  }
  return { bounds, [Symbol.iterator]: () => iterateRange(bounds) };
}

export function* rangeValues(
  positions: Iterable<CellPosition>,
  lookup: (position: CellPosition) => CellValue | undefined,
): Generator<CellValue> {
  for (const position of positions) {
    const value = lookup(position);
    // a blank is null
    // only a missing address returns undefined
    yield value === undefined ? formulaError("#REF!") : value;
  }
}
