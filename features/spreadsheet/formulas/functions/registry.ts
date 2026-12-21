import { sum } from "./math.ts";
import { average, count, countA, max, min } from "./statistical.ts";
import type { FormulaFunction } from "./types";

export function createFunctionRegistry(definitions: readonly FormulaFunction[]): ReadonlyMap<string, FormulaFunction> {
  const registry = new Map<string, FormulaFunction>();
  for (const definition of definitions) {
    const name = definition.name.toUpperCase();
    if (registry.has(name)) throw new Error(`Duplicate spreadsheet function: ${name}`);
    registry.set(name, definition);
  }
  return registry;
}

export const spreadsheetFunctions = createFunctionRegistry([sum, average, min, max, count, countA]);

export const functionCatalog = Array.from(spreadsheetFunctions, ([name, { description }]) => ({
  name, description,
})).sort((a, b) => a.name.localeCompare(b.name, "en"));
