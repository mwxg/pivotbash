import type { CellValue } from "../../cell";
import type { CellBounds } from "../../ranges";

export type FunctionArgument =
  | { type: "scalar"; value: CellValue }
  | { type: "reference"; value: CellValue }
  | { type: "range"; bounds: CellBounds; values: Iterable<CellValue> };

export type FunctionArguments = readonly (() => FunctionArgument)[];

export type FormulaFunction = {
  name: string;
  description: string;
  minArguments: number;
  maxArguments: number;
  // Resolve only the arguments the function needs.
  evaluate: (args: FunctionArguments) => CellValue;
};
