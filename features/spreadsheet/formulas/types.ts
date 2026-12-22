import type { FormulaErrorCode } from "./errors";
import type { CellReference } from "./references";

export type ArithmeticOperator = "+" | "-" | "*" | "/" | "^";
export type ComparisonOperator = "=" | "<>" | "<" | ">" | "<=" | ">=";
export type BinaryOperator = ArithmeticOperator | ComparisonOperator;
type Literal = { type: "literal"; value: string | boolean };
export type FormulaToken = { start: number; end: number } & (
  | Literal
  | { type: "error"; code: FormulaErrorCode }
  | { type: "number"; value: number }
  | { type: "reference"; reference: CellReference }
  | { type: "identifier"; name: string }
  | { type: "symbol"; symbol: BinaryOperator | "%" | "(" | ")" | ":" | "," }
);

export type FormulaNode =
  | Literal
  | { type: "range"; start: CellReference; end: CellReference }
  | { type: "function"; name: string; arguments: FormulaNode[] }
  | { type: "error"; code: FormulaErrorCode }
  | { type: "number"; value: number }
  | { type: "reference"; reference: CellReference }
  | { type: "unary"; operator: "+" | "-" | "%"; operand: FormulaNode }
  | { type: "binary"; operator: BinaryOperator; left: FormulaNode; right: FormulaNode };

export class FormulaSyntaxError extends SyntaxError {
  readonly position: number;

  constructor(message: string, position: number) {
    super(message);
    this.name = "FormulaSyntaxError";
    this.position = position;
  }
}
