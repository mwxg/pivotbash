import { evaluateFormula } from "../evaluator.ts";
import { parseFormula } from "../parser.ts";

// Use raw cell values so numeric text, booleans and blanks retain their types.
export function evaluate(source, cells = []) {
  return evaluateFormula(parseFormula(source), {
    bounds: { rowCount: cells.length, columnCount: cells[0]?.length ?? 0 },
    resolveReference: ({ rowIndex, columnIndex }) => cells[rowIndex]?.[columnIndex],
  });
}
