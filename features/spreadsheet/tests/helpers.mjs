import { cellFromInput, initializeWorkbook } from "../workbook.ts";

// Parse each string as user input and calculate the initial formula results.
export function bookFromInputs(...rows) {
  const cells = rows.map(row => row.map(cellFromInput));
  return initializeWorkbook({ editable: true, sheets: [{ cells }] });
}
