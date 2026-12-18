"use client";

import { useState } from "react";
import { Worksheet } from "./Worksheet";
import { createSheet, pasteCells, updateCell, type Workbook } from "./workbook";

export function WorkbookEditor() {
  const [workbook, setWorkbook] = useState<Workbook>(() => ({
    sheets: [createSheet(100, 26)],
  }));

  return (
    <Worksheet
      sheet={workbook.sheets[0]}
      onCellChange={(rowIndex, columnIndex, value) => {
        setWorkbook((current) => updateCell(current, 0, rowIndex, columnIndex, value));
      }}
      onWriteCells={(rowIndex, columnIndex, block, cutSource) => {
        setWorkbook((current) => pasteCells(current, 0, rowIndex, columnIndex, block, cutSource));
      }}
    />
  );
}
