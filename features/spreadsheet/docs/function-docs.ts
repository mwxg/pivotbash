import type { FormulaFunction } from "../formulas/functions/types";

type Parameter = {
  name: string;
  type: string;
  description: string;
  repeats?: boolean;
};

type FunctionDocs = {
  definition: Pick<FormulaFunction, "name" | "description" | "minArguments" | "maxArguments">;
  category: string;
  parameters: Parameter[];
  remarks?: string[];
};

export function describeFunction({ definition, category, parameters, remarks = [] }: FunctionDocs) {
  const { name, description, minArguments, maxArguments } = definition;
  // a repeating final parameter represents all remaining optional positions
  const repeating = parameters.length < maxArguments;
  if (parameters.length < minArguments || parameters.length > maxArguments ||
      repeating !== !!parameters.at(-1)?.repeats ||
      parameters.slice(0, -1).some(parameter => parameter.repeats)) {
    throw new Error(`Argument documentation for ${name} does not match its registered limits`);
  }

  const argumentRows = parameters.map<[string, string]>((parameter, index) => {
    const label = index < minArguments ? parameter.name : `[${parameter.name}]`;
    const suffix = parameter.repeats ? ", …" : "";
    return [label + suffix, `${parameter.type}. ${parameter.description}`];
  });
  const signature = `=${name}(${argumentRows.map(([label]) => label).join(", ")})`;
  return { name, description, category, signature, argumentRows, remarks, maxArguments, repeating };
}
