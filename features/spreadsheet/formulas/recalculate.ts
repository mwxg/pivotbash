import { sameCellValue, type Cell, type CellPosition, type CellValue } from "../cell.ts";
import type { Sheet, Workbook } from "../workbook";
import { formulaError, isFormulaError } from "./errors.ts";
import { evaluateFormula, type EvaluationContext } from "./evaluator.ts";
import { parseFormula } from "./parser.ts";
import { resolveRange } from "./range.ts";
import { FormulaSyntaxError, type FormulaNode } from "./types.ts";

type Calculation = {
  rowIndex: number;
  columnIndex: number;
  expression?: FormulaNode;
  remaining: number;
  dependents: Calculation[];
  result?: CellValue;
};

function recalculateSheet(sheet: Sheet): Sheet {
  // each formula gets one calculation per position, even if cells share an object
  const calculations: Calculation[] = [];
  const positions = sheet.cells.map((row, rowIndex) => row.map((cell, columnIndex) => {
    if (cell.formula === null) return;
    const calculation: Calculation = { rowIndex, columnIndex, remaining: 0, dependents: [] };
    try {
      calculation.expression = parseFormula(cell.formula);
    } catch (error) {
      if (!(error instanceof FormulaSyntaxError)) throw error;
      calculation.result = formulaError("#VALUE!");
    }
    calculations.push(calculation);
    return calculation;
  }));

  const bounds = { rowCount: positions.length, columnCount: positions[0]?.length ?? 0 };

  function registerDependency(calculation: Calculation, { rowIndex, columnIndex }: CellPosition) {
    const dependency = positions[rowIndex]?.[columnIndex];
    if (!dependency) return;
    // Each occurrence, including overlaps, gets a matching release when the dependency finishes.
    dependency.dependents.push(calculation);
    calculation.remaining++;
  }

  const ready: Calculation[] = [];
  for (const calculation of calculations) {
    const nodes = calculation.expression ? [calculation.expression] : [];
    while (nodes.length) {
      const node = nodes.pop()!;
      if (node.type === "binary") nodes.push(node.left, node.right);
      if (node.type === "unary") nodes.push(node.operand);
      if (node.type === "reference") registerDependency(calculation, node.reference);
      if (node.type === "function") {
        for (const argument of node.arguments) nodes.push(argument);
      }
      if (node.type === "range") {
        const range = resolveRange(node, bounds);
        // Invalid rectangles have no dependencies. Evaluation determines the displayed error.
        if (isFormulaError(range)) continue;
        for (const position of range) registerDependency(calculation, position);
      }
    }
    if (calculation.remaining === 0) ready.push(calculation);
  }

  const context: EvaluationContext = {
    bounds,
    resolveReference: ({ rowIndex, columnIndex }) => {
      const dependency = positions[rowIndex]?.[columnIndex];
      return dependency ? dependency.result : sheet.cells[rowIndex]?.[columnIndex]?.value;
    },
  };

  // Resolve dependencies before their consumers without recursing down long chains.
  while (ready.length) {
    const calculation = ready.pop()!;
    if (calculation.expression) {
      calculation.result = evaluateFormula(calculation.expression, context);
    }
    for (const dependent of calculation.dependents) {
      dependent.remaining--;
      if (dependent.remaining === 0) ready.push(dependent);
    }
  }

  let cells: Cell[][] = sheet.cells;
  for (const { rowIndex, columnIndex, result } of calculations) {
    // only cycles and formulas depending on them remain unresolved
    const value = result === undefined ? formulaError("#CIRC!") : result;
    const row = sheet.cells[rowIndex];
    const cell = row[columnIndex];
    if (sameCellValue(cell.value, value)) continue;
    if (cells === sheet.cells) cells = sheet.cells.slice();
    if (cells[rowIndex] === row) cells[rowIndex] = row.slice();
    cells[rowIndex][columnIndex] = { ...cell, value };
  }
  return cells === sheet.cells ? sheet : { ...sheet, cells };
}

export function recalculateWorkbook(workbook: Workbook): Workbook {
  const sheets = workbook.sheets.map(recalculateSheet);
  return sheets.every((sheet, index) => sheet === workbook.sheets[index])
    ? workbook
    : { ...workbook, sheets };
}
