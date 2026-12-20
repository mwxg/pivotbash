import type { CellValue } from "../../cell";
import { formulaError, isFormulaError, type FormulaError } from "../errors.ts";
import type { EvaluationContext, evaluateFormula } from "../evaluator";
import { rangeValues, resolveRange } from "../range.ts";
import type { FormulaNode } from "../types";
import type { FunctionArgument, FunctionArguments } from "./types";

export function* argumentValues(args: FunctionArguments): Generator<CellValue> {
  for (const read of args) {
    const argument = read();
    if (argument.type === "range") yield* argument.values;
    else yield argument.value;
  }
}

// Numeric aggregates skip nonnumeric cells and stop at the first error.
export function* numericValues(args: FunctionArguments): Generator<number | FormulaError> {
  for (const value of argumentValues(args)) {
    if (isFormulaError(value)) {
      yield value;
      return;
    }
    if (typeof value === "number") yield value;
  }
}

// Resolve one argument at a time so callers can decide which expressions to evaluate.
export function resolveArgument(
  node: FormulaNode,
  context: EvaluationContext,
  evaluate: typeof evaluateFormula,
): FunctionArgument {
  if (node.type === "reference") {
    const value = context.resolveReference(node.reference);
    return { type: "reference", value: value === undefined ? formulaError("#REF!") : value };
  }
  if (node.type === "range") {
    const range = resolveRange(node, context.bounds);
    if (isFormulaError(range)) return { type: "scalar", value: range };
    return {
      type: "range",
      bounds: range.bounds,
      values: { [Symbol.iterator]: () => rangeValues(range, context.resolveReference) },
    };
  }
  return { type: "scalar", value: evaluate(node, context) };
}
