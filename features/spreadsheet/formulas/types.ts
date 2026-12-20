import type { FormulaErrorCode } from "./errors";
import type { CellReference } from "./references";

export type BinaryOperator = "+" | "-" | "*" | "/" | "^";
export type FormulaToken = { start: number; end: number } & (
  | { type: "error"; code: FormulaErrorCode }
  | { type: "number"; value: number }
  | { type: "reference"; reference: CellReference }
  | { type: "identifier"; name: string }
  | { type: "symbol"; symbol: BinaryOperator | "%" | "(" | ")" | ":" | "," }
);

export type FormulaNode =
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
