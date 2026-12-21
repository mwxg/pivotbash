import assert from "node:assert/strict";
import test from "node:test";
import { describeFunction } from "../function-docs.ts";
import { documentedFunctions } from "../functions.ts";
import { spreadsheetFunctions } from "../../formulas/functions/registry.ts";

function describe(name, minArguments, maxArguments, parameters) {
  return describeFunction({
    definition: { name, description: "Test function", minArguments, maxArguments },
    category: "Test",
    parameters,
  });
}

const number = { name: "number", type: "Number", description: "The input." };

test("fixed signatures show only the declared arguments", () => {
  const zero = describe("TODAY", 0, 0, []);
  assert.equal(zero.signature, "=TODAY()");
  assert.deepEqual(zero.argumentRows, []);
  const single = describe("ABS", 1, 1, [number]);
  assert.equal(single.signature, "=ABS(number)");
  assert.deepEqual(single.argumentRows, [["number", "Number. The input."]]);
  assert.equal(describe("ROUND", 2, 2, [
    number, { name: "num_digits", type: "Integer", description: "Decimal places." },
  ]).signature, "=ROUND(number, num_digits)");
});

test("mixed types and optional arguments use the same labels in syntax and argument rows", () => {
  const result = describe("SUMIF", 2, 3, [
    { name: "range", type: "Range", description: "Cells to check." },
    { name: "criteria", type: "Text or number", description: "The condition." },
    { name: "sum_range", type: "Range", description: "Cells to add." },
  ]);
  assert.equal(result.signature, "=SUMIF(range, criteria, [sum_range])");
  assert.deepEqual(result.argumentRows[1], ["criteria", "Text or number. The condition."]);
  assert.equal(result.argumentRows[2][0], "[sum_range]");
});

test("every registered function has documentation and current aggregates keep their repeating signatures", () => {
  assert.deepEqual(documentedFunctions.map(fn => fn.name).sort(), [...spreadsheetFunctions.keys()].sort());
  const signatures = new Map(documentedFunctions.map(fn => [fn.name, fn.signature]));
  assert.equal(signatures.get("SUM"), "=SUM(number1, [number2], …)");
  assert.equal(signatures.get("COUNT"), "=COUNT(value1, [value2], …)");
});

test("reject missing arguments and misplaced repeats", () => {
  assert.throws(() => describe("ROUND", 2, 2, [number]), /registered limits/);
  assert.throws(() => describe("TEST", 1, 3, [number]), /registered limits/);
  assert.throws(() => describe("TEST", 1, 2, [{ ...number, repeats: true }, number]), /registered limits/);
});
