import type { ChallengeValidation } from "./challenge";
import { validateChallengeAnswer } from "./validate-challenge.ts";
import { editCell, pasteCells, type PendingEdit, type Workbook } from "../spreadsheet/workbook.ts";

export function submitChallenge(
  workbook: Workbook,
  answer: Workbook,
  startedAt: number,
  pending: PendingEdit | null,
  validation?: ChallengeValidation,
) {
  // Stop the clock before parsing the draft, recalculating or checking the answer.
  const elapsed = performance.now() - startedAt;
  let updated = workbook;
  if (pending) {
    const { rowIndex, columnIndex, draft } = pending;
    const cell = editCell(workbook.sheets[0].cells[rowIndex][columnIndex], draft);
    updated = pasteCells(workbook, 0, rowIndex, columnIndex, [[cell]]);
  }

  if (!validateChallengeAnswer(updated, answer, validation)) {
    return { workbook: updated, finishTime: null };
  }
  return { workbook: { ...updated, editable: false }, finishTime: elapsed };
}
