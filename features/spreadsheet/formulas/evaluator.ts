import { parseCellInput, type CellPosition, type CellValue } from "../cell.ts";
import { formulaError, type FormulaError } from "./errors.ts";
import type { SheetBounds } from "./references";
import type { BinaryOperator, FormulaNode } from "./types";

type NumericResult = number | FormulaError;
export type EvaluationContext = {
  bounds: SheetBounds;
  // A blank cell returns null and an invalid address returns undefined.
  resolveReference: (position: CellPosition) => CellValue | undefined;
};

function finite(value: number): NumericResult {
  if (!Number.isFinite(value)) return formulaError("#NUM!");
  return value === 0 ? 0 : value;
}

function numeric(value: CellValue): NumericResult {
  if (value === null) return 0;
  if (typeof value === "object") return value;
  if (typeof value === "boolean") return Number(value);
  if (typeof value === "number") return finite(value);

  const parsed = parseCellInput(value);
  return typeof parsed === "number" ? parsed : formulaError("#VALUE!");
}

function calculate(operator: BinaryOperator, left: number, right: number): NumericResult {
  switch (operator) {
    case "+": return finite(left + right);
    case "-": return finite(left - right);
    case "*": return finite(left * right);
    case "/": return right === 0 ? formulaError("#DIV/0!") : finite(left / right);
    case "^":
      if (left === 0 && right < 0) return formulaError("#DIV/0!");
      if (left === 0 && right === 0) return formulaError("#NUM!");
      return finite(left ** right);
  }
}

export function evaluateFormula(expression: FormulaNode, context: EvaluationContext): CellValue {
  // Only arithmetic coerces text and booleans. A direct reference preserves their types.
  if (expression.type === "reference") {
    const value = context.resolveReference(expression.reference);
    if (value === undefined) return formulaError("#REF!");
    if (typeof value === "number") return finite(value);
    return value ?? 0;
  }

  // Walk the left spine iteratively so long sums don't overflow the call stack.
  const pending = [];
  let node: FormulaNode = expression;
  while (node.type === "binary" || node.type === "unary") {
    pending.push(node);
    node = node.type === "binary" ? node.left : node.operand;
  }
  if (node.type === "error") return formulaError(node.code);
  if (node.type === "range") return formulaError("#VALUE!");
  if (node.type === "function") return formulaError("#NAME?");
  let result = node.type === "number" ? finite(node.value) : numeric(evaluateFormula(node, context));
  while (pending.length) {
    if (typeof result !== "number") return result;
    const operation = pending.pop()!;
    if (operation.type === "unary") {
      if (operation.operator === "-") result = finite(-result);
      else if (operation.operator === "%") result = finite(result / 100);
    } else {
      const right = numeric(evaluateFormula(operation.right, context));
      if (typeof right !== "number") return right;
      result = calculate(operation.operator, result, right);
    }
  }
  return result;
}
