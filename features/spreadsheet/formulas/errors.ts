const errorCodes = ["#DIV/0!", "#VALUE!", "#REF!", "#NAME?", "#NUM!", "#N/A", "#CIRC!"] as const;

export type FormulaErrorCode = typeof errorCodes[number];
export type FormulaError = { kind: "error"; code: FormulaErrorCode };

export function matchErrorCode(source: string, start: number): FormulaErrorCode | undefined {
  return errorCodes.find(code => source.slice(start, start + code.length).toUpperCase() === code);
}

export function formulaError(code: FormulaErrorCode): FormulaError {
  return { kind: "error", code };
}

export function isFormulaError(value: unknown): value is FormulaError {
  return typeof value === "object" && value !== null &&
    "kind" in value && value.kind === "error" &&
    "code" in value && errorCodes.some((code) => code === value.code);
}
