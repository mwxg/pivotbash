import type { FormulaError } from "./formulas/errors";

export type CellValue = string | number | boolean | FormulaError | null;

export type CellAlignment = "general" | "left" | "center" | "right";

export type CellPosition = { rowIndex: number; columnIndex: number };
export type PendingEdit = CellPosition & { draft: string };

export type Cell = {
  value: CellValue;
  formula: string | null;
  alignment: CellAlignment;
};

export function columnLabel(columnIndex: number): string {
  let label = "";
  for (let n = columnIndex + 1; n > 0; n = Math.floor((n - 1) / 26)) {
    label = String.fromCharCode(65 + (n - 1) % 26) + label;
  }
  return label;
}

export function cellAddress(rowIndex: number, columnIndex: number): string {
  return `${columnLabel(columnIndex)}${rowIndex + 1}`;
}

export function createCell(
  value: CellValue,
  alignment: CellAlignment = "general",
): Cell {
  return { value, alignment, formula: null };
}

export function cellFromInput(input: string): Cell {
  if (input.startsWith("=")) return { ...createCell(null), formula: input };
  return createCell(parseCellInput(input));
}

export function editCell(cell: Cell, input: string): Cell {
  return { ...cellFromInput(input), alignment: cell.alignment };
}

export function resolveAlignment({ alignment, value }: Cell): Exclude<CellAlignment, "general"> {
  if (alignment !== "general") return alignment;
  if (typeof value === "number") return "right";
  if (value === null || typeof value === "string") return "left";
  return "center";
}

export function displayCellValue({ value, formula }: Cell): string {
  // Show the source while a formula has no calculated result.
  if (value === null) return formula ?? "";
  if (typeof value === "boolean") return value ? "TRUE" : "FALSE";
  return typeof value === "object" ? value.code : String(value);
}

export function sameCellValue(a: CellValue, b: CellValue): boolean {
  return a === b || (a !== null && b !== null && typeof a === "object" &&
    typeof b === "object" && a.code === b.code);
}

export function parseCellInput(input: string): CellValue {
  if (input === "") return null;

  const trimmed = input.trim();
  if (/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(trimmed)) {
    const number = Number(trimmed);
    if (Number.isFinite(number)) return number;
  }

  return input;
}
