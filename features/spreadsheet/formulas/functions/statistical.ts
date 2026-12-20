import { formulaError } from "../errors.ts";
import { argumentValues, numericValues } from "./arguments.ts";
import type { FormulaFunction } from "./types";

export const average: FormulaFunction = {
  name: "AVERAGE",
  description: "Returns the arithmetic mean of the numbers.",
  minArguments: 1,
  maxArguments: 255,
  evaluate(args) {
    let total = 0;
    let count = 0;
    for (const value of numericValues(args)) {
      if (typeof value !== "number") return value;
      total += value;
      count++;
    }
    return count === 0 ? formulaError("#DIV/0!") : total / count;
  },
};

function extremum(name: "MIN" | "MAX", description: string, select: (a: number, b: number) => number): FormulaFunction {
  return {
    name,
    description,
    minArguments: 1,
    maxArguments: 255,
    evaluate(args) {
      let result: number | undefined;
      for (const value of numericValues(args)) {
        if (typeof value !== "number") return value;
        result = result === undefined ? value : select(result, value);
      }
      return result ?? 0;
    },
  };
}

export const min = extremum("MIN", "Returns the smallest number.", Math.min);
export const max = extremum("MAX", "Returns the largest number.", Math.max);

export const count: FormulaFunction = {
  name: "COUNT",
  description: "Counts numeric values.",
  minArguments: 1,
  maxArguments: 255,
  evaluate(args) {
    let total = 0;
    for (const value of argumentValues(args)) {
      if (typeof value === "number") total++;
    }
    return total;
  },
};

export const countA: FormulaFunction = {
  name: "COUNTA",
  description: "Counts nonempty values, including text, booleans, and errors.",
  minArguments: 1,
  maxArguments: 255,
  evaluate(args) {
    let total = 0;
    for (const value of argumentValues(args)) {
      if (value !== null) total++;
    }
    return total;
  },
};
