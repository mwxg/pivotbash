import type { Workbook } from "../spreadsheet/workbook";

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
};
