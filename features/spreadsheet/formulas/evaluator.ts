import { parseCellInput, type CellPosition, type CellValue } from "../cell.ts";
import { formulaError, isFormulaError, type FormulaError } from "./errors.ts";
import { compare, isComparison } from "./comparison.ts";
import { resolveArgument } from "./functions/arguments.ts";
import { spreadsheetFunctions } from "./functions/registry.ts";
import type { FormulaFunction } from "./functions/types";
import type { SheetBounds } from "./references";
import type { ArithmeticOperator, FormulaNode } from "./types";

type NumericResult = number | FormulaError;
export type EvaluationContext = {
  bounds: SheetBounds;
  functions?: ReadonlyMap<string, FormulaFunction>;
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

function calculate(operator: ArithmeticOperator, left: number, right: number): NumericResult {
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

function evaluateCall(node: Extract<FormulaNode, { type: "function" }>, context: EvaluationContext): CellValue {
  const definition = (context.functions ?? spreadsheetFunctions).get(node.name.toUpperCase());
  if (!definition) return formulaError("#NAME?");
  const count = node.arguments.length;
  if (count < definition.minArguments || count > definition.maxArguments) return formulaError("#VALUE!");

  const args = node.arguments.map(argument => () => resolveArgument(argument, context, evaluateFormula));
  const value = definition.evaluate(args);
  return typeof value === "number" ? finite(value) : value;
}

function evaluateLeaf(node: Exclude<FormulaNode, { type: "binary" | "unary" }>, context: EvaluationContext): CellValue {
  switch (node.type) {
    case "literal": return node.value;
    case "number": return finite(node.value);
    case "function": return evaluateCall(node, context);
    case "error": return formulaError(node.code);
    case "range": return formulaError("#VALUE!");
    case "reference": {
      const value = context.resolveReference(node.reference);
      if (value === undefined) return formulaError("#REF!");
      return typeof value === "number" ? finite(value) : value;
    }
  }
}

function evaluateExpression(expression: FormulaNode, context: EvaluationContext): CellValue {
  // Walk the left spine iteratively so long sums don't overflow the call stack.
  const pending = [];
  let node: FormulaNode = expression;
  while (node.type === "binary" || node.type === "unary") {
    pending.push(node);
    node = node.type === "binary" ? node.left : node.operand;
  }
  let result = evaluateLeaf(node, context);
  while (pending.length) {
    if (isFormulaError(result)) return result;
    const operation = pending.pop()!;
    if (operation.type === "unary") {
      result = numeric(result);
      if (typeof result !== "number") return result;
      if (operation.operator === "-") result = finite(-result);
      else if (operation.operator === "%") result = finite(result / 100);
    } else if (isComparison(operation.operator)) {
      const right = evaluateExpression(operation.right, context);
      if (isFormulaError(right)) return right;
      result = compare(operation.operator, result, right);
    } else {
      result = numeric(result);
      if (typeof result !== "number") return result;
      const right = numeric(evaluateFormula(operation.right, context));
      if (typeof right !== "number") return right;
      result = calculate(operation.operator, result, right);
    }
  }
  return result;
}

export function evaluateFormula(expression: FormulaNode, context: EvaluationContext): CellValue {
  // A blank reference displays zero, but comparisons need the original blank.
  const value = evaluateExpression(expression, context);
  return expression.type === "reference" && value === null ? 0 : value;
}
