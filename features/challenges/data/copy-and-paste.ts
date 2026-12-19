import { createCell, createSheet } from "../../spreadsheet/workbook";
import type { Challenge } from "../challenge";

const fruits = ["Apple", "Banana", "Orange", "Grape", "Mango"];
const startingSheet = createSheet(50, 26);
const answerSheet = createSheet(50, 26);

fruits.forEach((fruit, rowIndex) => {
  startingSheet.cells[rowIndex][0] = createCell(fruit);
  answerSheet.cells[rowIndex][0] = createCell(fruit);
  answerSheet.cells[rowIndex][1] = createCell(fruit);
});

export const copyAndPaste: Challenge = {
  id: "official-001",
  slug: "copy-and-paste",
  title: "Copy and Paste",
  creator: "PivotBash",
  instructions: "Copy the contents of A1:A5 into B1:B5.",
  description: "Copy all five cells at once. Select B1 as the starting point for your paste.",
  recommendedTime: 15,
  startingWorkbook: { sheets: [startingSheet] },
  answerWorkbook: { sheets: [answerSheet] },
};
