import type { BinaryOperator, ComparisonOperator } from "./types";

type Scalar = number | string | boolean;

export function isComparison(operator: BinaryOperator): operator is ComparisonOperator {
  return operator === "=" || operator === "<>" || operator === "<" || operator === ">" ||
    operator === "<=" || operator === ">=";
}

function blankFor(other: Scalar | null): Scalar {
  if (typeof other === "string") return "";
  if (typeof other === "boolean") return false;
  return 0;
}

function rank(value: Scalar) {
  if (typeof value === "number") return 0;
  if (typeof value === "string") return 1;
  return 2;
}

const textOrder = new Intl.Collator("en", { sensitivity: "accent" });

function order(left: Scalar, right: Scalar) {
  if (typeof left !== typeof right) return rank(left) - rank(right);
  if (typeof left === "string" && typeof right === "string") return textOrder.compare(left, right);
  return Number(left) - Number(right);
}

export function compare(operator: ComparisonOperator, left: Scalar | null, right: Scalar | null) {
  const difference = order(left ?? blankFor(right), right ?? blankFor(left));
  switch (operator) {
    case "=": return difference === 0;
    case "<>": return difference !== 0;
    case "<": return difference < 0;
    case ">": return difference > 0;
    case "<=": return difference <= 0;
    case ">=": return difference >= 0;
  }
}
