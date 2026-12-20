import { initializeWorkbook } from "../spreadsheet/workbook";
import type { Challenge } from "./challenge";
import { copyAndPaste } from "./data/copy-and-paste";

export const challenges: Challenge[] = [copyAndPaste].map(challenge => ({
  ...challenge,
  startingWorkbook: initializeWorkbook(challenge.startingWorkbook),
  answerWorkbook: initializeWorkbook(challenge.answerWorkbook),
}));

export function getChallengeBySlug(slug: string) {
  return challenges.find((challenge) => challenge.slug === slug);
}
