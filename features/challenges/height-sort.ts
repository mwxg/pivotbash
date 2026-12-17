import type { Workbook } from "../spreadsheet/workbook";

export const heightSortWorkbook: Workbook = {
  columns: [
    { id: "name", label: "Name" },
    { id: "height", label: "Height (cm)" },
  ],
  rows: [
    { id: "r1", cells: { name: "Maya", height: 172 } },
    { id: "r2", cells: { name: "Leo", height: 158 } },
    { id: "r3", cells: { name: "Sam", height: 165 } },
  ],
};