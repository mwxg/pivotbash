import { sameCellValue, type Cell, type CellValue } from "../cell.ts";
import type { Sheet, Workbook } from "../workbook";
import { formulaError } from "./errors.ts";
import { evaluateFormula } from "./evaluator.ts";
import { parseFormula } from "./parser.ts";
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

  // count each reference once per occurrence
  // the matching dependent entry
  // releases it when the referenced formula finishes
  const ready: Calculation[] = [];
  for (const calculation of calculations) {
    const nodes = calculation.expression ? [calculation.expression] : [];
    while (nodes.length) {
      const node = nodes.pop()!;
      if (node.type === "binary") nodes.push(node.left, node.right);
      if (node.type === "unary") nodes.push(node.operand);
      if (node.type === "reference") {
        const { rowIndex, columnIndex } = node.reference;
        const dependency = positions[rowIndex]?.[columnIndex];
        if (dependency) {
          dependency.dependents.push(calculation);
          calculation.remaining++;
        }
      }
    }
    if (calculation.remaining === 0) ready.push(calculation);
  }

  // Resolve dependencies before their consumers without recursing down long chains.
  while (ready.length) {
    const calculation = ready.pop()!;
    if (calculation.expression) {
      calculation.result = evaluateFormula(calculation.expression, ({ rowIndex, columnIndex }) => {
        const dependency = positions[rowIndex]?.[columnIndex];
        return dependency ? dependency.result : sheet.cells[rowIndex]?.[columnIndex]?.value;
      });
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
