import { formulaError } from "../errors.ts";
import { numericValues } from "./arguments.ts";
import type { FormulaFunction } from "./types";

export const sum: FormulaFunction = {
  name: "SUM",
  description: "Adds numbers from individual values, cells, and ranges.",
  minArguments: 1,
  maxArguments: 255,
  evaluate(args) {
    let total = 0;
    for (const value of numericValues(args)) {
      if (typeof value !== "number") return value;
      total += value;
      if (!Number.isFinite(total)) return formulaError("#NUM!");
    }
    return total;
  },
};
