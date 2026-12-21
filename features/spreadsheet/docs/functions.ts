import { sum } from "../formulas/functions/math.ts";
import { average, count, countA, max, min } from "../formulas/functions/statistical.ts";
import { describeFunction } from "./function-docs.ts";

const numericInputs = "Blank cells, text, and booleans are skipped. An error in the input carries through to the result.";

export const documentedFunctions = [
  describeFunction({
    definition: sum,
    category: "Math",
    parameters: [
      { name: "number1", type: "Number or range", description: "The first input to add." },
      { name: "number2", type: "Number or range", description: "Additional inputs to include in the total.", repeats: true },
    ],
    remarks: [numericInputs, "SUM returns 0 when there are no numbers. A running total too large to store produces a #NUM! error."],
  }),
  describeFunction({
    definition: average,
    category: "Statistical",
    parameters: [
      { name: "number1", type: "Number or range", description: "The first input to include in the mean." },
      { name: "number2", type: "Number or range", description: "Each numeric value has equal weight, even across ranges of different sizes.", repeats: true },
    ],
    remarks: [numericInputs, "AVERAGE divides the sum by the count of numeric values, including zeros. With no numbers, it returns a #DIV/0! error."],
  }),
  describeFunction({
    definition: min,
    category: "Statistical",
    parameters: [
      { name: "number1", type: "Number or range", description: "The first input to compare." },
      { name: "number2", type: "Number or range", description: "Additional inputs to search for a smaller number.", repeats: true },
    ],
    remarks: [numericInputs, "A blank cell cannot lower the minimum. If all numbers are positive, MIN returns the smallest positive value. With no numbers, it returns 0."],
  }),
  describeFunction({
    definition: max,
    category: "Statistical",
    parameters: [
      { name: "number1", type: "Number or range", description: "The first input to compare." },
      { name: "number2", type: "Number or range", description: "Additional inputs to search for a larger number.", repeats: true },
    ],
    remarks: [numericInputs, "A blank cell cannot raise the maximum. If all numbers are negative, MAX returns the one closest to zero. With no numbers, it returns 0."],
  }),
  describeFunction({
    definition: count,
    category: "Statistical",
    parameters: [
      { name: "value1", type: "Value or range", description: "The first input to check for numbers." },
      { name: "value2", type: "Value or range", description: "Additional inputs to check for numbers.", repeats: true },
    ],
    remarks: ["COUNT includes zero and negative numbers. It skips blanks, text (including numbers stored as text), booleans, and errors. It returns 0 if nothing is numeric."],
  }),
  describeFunction({
    definition: countA,
    category: "Statistical",
    parameters: [
      { name: "value1", type: "Value or range", description: "The first input to check for content." },
      { name: "value2", type: "Value or range", description: "Additional inputs to check for nonempty values.", repeats: true },
    ],
    remarks: ["COUNTA skips only empty cells. Zero, FALSE, text, and error values each count as one. A fully blank range returns 0."],
  }),
];
