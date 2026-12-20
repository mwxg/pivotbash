import type { CellValue } from "../../cell";
import type { CellBounds } from "../../ranges";

export type FunctionArgument =
  | { type: "scalar"; value: CellValue }
  | { type: "reference"; value: CellValue }
  | { type: "range"; bounds: CellBounds; values: Iterable<CellValue> };
