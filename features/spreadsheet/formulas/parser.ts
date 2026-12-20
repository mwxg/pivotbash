import { tokenizeFormula } from "./tokenizer.ts";
import { FormulaSyntaxError, type BinaryOperator, type FormulaNode, type FormulaToken } from "./types.ts";

const precedence: Record<BinaryOperator, number> = {
  "+": 1, "-": 1, "*": 2, "/": 2, "^": 3,
};

export function parseFormula(source: string): FormulaNode {
  return parseTokens(tokenizeFormula(source), source.length);
}

// Excel applies signs before percent, then powers. Equal priorities group left to right.
export function parseTokens(tokens: FormulaToken[], sourceLength: number): FormulaNode {
  let index = 0;

  function operand(depth: number): FormulaNode {
    const token = tokens[index++];
    if (!token) throw new FormulaSyntaxError("Expected an operand", sourceLength);
    if (depth > 256) throw new FormulaSyntaxError("Formula nested too deeply", token.start);
    if (token.type === "number") return { type: "number", value: token.value };
    if (token.type === "error") return { type: "error", code: token.code };
    if (token.type === "reference") return { type: "reference", reference: token.reference };
    if (token.type === "identifier") throw new FormulaSyntaxError("Unsupported function call", token.start);

    if (token.symbol === "+" || token.symbol === "-") {
      return { type: "unary", operator: token.symbol, operand: operand(depth + 1) };
    }
    if (token.symbol === "(") {
      const node = expression(1, depth + 1);
      const close = tokens[index++];
      if (close?.type !== "symbol" || close.symbol !== ")") {
        throw new FormulaSyntaxError("Expected ')'", close?.start ?? sourceLength);
      }
      return node;
    }
    throw new FormulaSyntaxError("Expected an operand", token.start);
  }

  function expression(minimum: number, depth: number): FormulaNode {
    let left = operand(depth);
    while (index < tokens.length) {
      const token = tokens[index];
      if (token.type !== "symbol" || token.symbol === ")" || token.symbol === "(" ||
          token.symbol === ":" || token.symbol === ",") break;
      const operator = token.symbol;
      if (operator === "%") {
        index++;
        left = { type: "unary", operator, operand: left };
        continue;
      }
      const priority = precedence[operator];
      if (priority < minimum) break;
      index++;
      const right = expression(priority + 1, depth);
      left = { type: "binary", operator, left, right };
    }
    return left;
  }

  const root = expression(1, 0);
  if (index < tokens.length) throw new FormulaSyntaxError("Unexpected token", tokens[index].start);
  return root;
}
