import { createContext, useContext } from "react";
import type { WorksheetController } from "./useWorksheet";

export const WorksheetContext = createContext<WorksheetController | null>(null);

export function useWorksheetContext() {
  const controller = useContext(WorksheetContext);
  if (!controller) throw new Error("Worksheet controls require a WorkbookEditor.");
  return controller;
}
