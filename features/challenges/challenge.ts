import type { Workbook } from "../spreadsheet/workbook";

export type ChallengeValidation = {
  // Omit for full-workbook comparison. Addresses refer to the first sheet.
  ranges?: string[];
};

export type Challenge = {
  id: string;
  slug: string;
  title: string;
  creator: string;
  instructions: string;
  description?: string;
  recommendedTime: number; // Seconds
  startingWorkbook: Workbook;
  answerWorkbook: Workbook;
  validation?: ChallengeValidation;
};
