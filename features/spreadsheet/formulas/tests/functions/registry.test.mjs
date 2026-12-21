import assert from "node:assert/strict";
import test from "node:test";
import { formulaError } from "../../errors.ts";
import { evaluateFormula } from "../../evaluator.ts";
import { createFunctionRegistry, functionCatalog, spreadsheetFunctions } from "../../functions/registry.ts";

test("the autocomplete catalog lists each registered function with its description in alphabetical order", () => {
  assert.deepEqual(functionCatalog.map(item => item.name), [...spreadsheetFunctions.keys()].sort());
  for (const { name, description } of functionCatalog) {
    assert.ok(description.trim());
    assert.equal(description, spreadsheetFunctions.get(name).description);
  }
});
import { parseFormula } from "../../parser.ts";

const first = {
  name: "First",
  description: "Return the first value of the first argument.",
  minArguments: 1,
  maxArguments: 2,
  evaluate([read]) {
    const arg = read();
    if (arg.type === "range") return arg.values[Symbol.iterator]().next().value;
    return arg.value;
  },
};

const functions = createFunctionRegistry([first, {
  name: "THREE",
  description: "Return three.",
  minArguments: 0,
  maxArguments: 0,
  evaluate: () => 3,
}]);

const context = {
  bounds: { rowCount: 2, columnCount: 2 },
  resolveReference: assert.fail,
};

function evaluate(source, resolveReference = assert.fail) {
  return evaluateFormula(parseFormula(source), { ...context, functions, resolveReference });
}

test("registry preserves metadata, rejects duplicate names and stays local to its context", () => {
  assert.equal(functions.get("FIRST").description, first.description);
  assert.throws(() => createFunctionRegistry([first, { ...first, name: "FIRST" }]), /Duplicate/);
  assert.equal(evaluate("=fIrSt(7)"), 7);
  assert.deepEqual(evaluateFormula(parseFormula("=FIRST(7)"), context), formulaError("#NAME?"));
});

test("lookup and argument limits are checked before evaluating arguments", () => {
  assert.deepEqual(evaluate("=UNKNOWN(A1)"), formulaError("#NAME?"));
  for (const source of ["=FIRST()", "=FIRST(A1,2,3)", "=THREE(A1)"]) {
    assert.deepEqual(evaluate(source), formulaError("#VALUE!"));
  }
  assert.equal(evaluate("=FIRST(42,A1)"), 42);
});

test("nested calls participate in arithmetic and propagate errors in evaluation order", () => {
  assert.equal(evaluate("=-FIRST(THREE()+1)*2+THREE()"), -5);
  assert.deepEqual(evaluate("=FIRST(1/0)+THREE()"), formulaError("#DIV/0!"));
  assert.deepEqual(evaluate("=1+FIRST(UNKNOWN())"), formulaError("#NAME?"));
});

test("dispatch preserves reference types and resolves a rectangle as one argument", () => {
  assert.equal(evaluate("=FIRST(A1)", () => "42"), "42");
  assert.equal(evaluate("=FIRST(B2:A1,0)", position => {
    assert.deepEqual(position, { rowIndex: 0, columnIndex: 0 });
    return false;
  }), false);
  assert.deepEqual(evaluate("=FIRST(A1:C2)"), formulaError("#REF!"));
});
