import { initializeWorkbook } from "../spreadsheet/workbook";
import type { Challenge } from "./challenge";
import { copyAndPaste } from "./data/copy-and-paste";
import { assertChallengeValidation } from "./validate-challenge";

export const challenges: Challenge[] = [copyAndPaste].map(challenge => {
  assertChallengeValidation(challenge);
  return {
    ...challenge,
    startingWorkbook: initializeWorkbook(challenge.startingWorkbook),
    answerWorkbook: initializeWorkbook(challenge.answerWorkbook),
  };
});

export function getChallengeBySlug(slug: string) {
  return challenges.find((challenge) => challenge.slug === slug);
}
