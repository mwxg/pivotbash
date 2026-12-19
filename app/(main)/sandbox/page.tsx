"use client";

import { useState } from "react";
import { createSheet } from "@/features/spreadsheet/workbook";
import { WorkbookEditor } from "@/features/spreadsheet/WorkbookEditor";

export default function Sandbox() {
  const [workbook, setWorkbook] = useState(() => ({ editable: true, sheets: [createSheet(50, 26)] }));

  return (
    <div className="p-2">
      <WorkbookEditor workbook={workbook} onWorkbookChange={setWorkbook} autoFocus />
    </div>
  );
}
