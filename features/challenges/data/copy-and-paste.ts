import { createCell, createSheet } from "../../spreadsheet/workbook.ts";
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
  description: "Try to copy all five cells at once.",
  recommendedTime: 15,
  validation: { ranges: ["A1:B5"] },
  startingWorkbook: { editable: true, sheets: [startingSheet] },
  answerWorkbook: { editable: false, sheets: [answerSheet] },
};
