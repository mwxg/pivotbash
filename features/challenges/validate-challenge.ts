import { haveSameRangeValues, haveSameWorkbookValues } from "../spreadsheet/compare-workbooks.ts";
import { parseRange, type CellBounds } from "../spreadsheet/ranges.ts";
import type { Sheet, Workbook } from "../spreadsheet/workbook";
import type { Challenge, ChallengeValidation } from "./challenge";

function fitsSheet(sheet: Sheet | undefined, bounds: CellBounds): boolean {
  if (!sheet || bounds.lastRow >= sheet.cells.length) return false;
  for (let row = bounds.firstRow; row <= bounds.lastRow; row++) {
    if (!sheet.cells[row]?.[bounds.lastColumn]) return false;
  }
  return true;
}

// Undefined selects the entire workbook. Null means the configuration is invalid.
function validationBounds(validation: ChallengeValidation | undefined, actual: Workbook, answer: Workbook) {
  if (validation === undefined) return undefined;
  if (!validation || typeof validation !== "object" || Array.isArray(validation)) return null;
  const { ranges } = validation;
  if (ranges === undefined) return undefined;
  if (!Array.isArray(ranges) || !ranges.length) return null;

  const bounds: CellBounds[] = [];
  for (const address of ranges) {
    if (typeof address !== "string") return null;
    const range = parseRange(address);
    if (!range || !fitsSheet(actual.sheets[0], range) || !fitsSheet(answer.sheets[0], range)) return null;
    bounds.push(range);
  }
  return bounds;
}

export function assertChallengeValidation(challenge: Challenge) {
  const { validation, startingWorkbook, answerWorkbook } = challenge;
  if (validationBounds(validation, startingWorkbook, answerWorkbook) === null) {
    throw new Error(`Invalid validation ranges for challenge "${challenge.slug}"`);
  }
}

export function validateChallengeAnswer(actual: Workbook, answer: Workbook, validation?: ChallengeValidation): boolean {
  const bounds = validationBounds(validation, actual, answer);
  if (bounds === undefined) return haveSameWorkbookValues(actual, answer);
  if (bounds === null) return false;
  return bounds.every(range => haveSameRangeValues(actual.sheets[0], answer.sheets[0], range));
}
