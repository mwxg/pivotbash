"use client";

import { useState } from "react";
import type { Sheet } from "./workbook";

export function Worksheet({ sheet }: { sheet: Sheet }) {
  const columns = sheet.cells[0] ?? [];

  const [selectedCell, setSelectedCell] = useState({
    rowIndex: 0,
    columnIndex: 0,
  });

  return (
    <table aria-label="Worksheet" className="border-collapse">
      <thead>
        <tr>
          <td />
          {columns.map((_, columnIndex) => (
            <th key={columnIndex} scope="col" className="text-center">
              {String.fromCharCode(65 + columnIndex)}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {sheet.cells.map((row, rowIndex) => (
          <tr key={rowIndex}>
            <th scope="row">{rowIndex + 1}</th>
            {row.map((value, columnIndex) => {
              const isSelected =
                selectedCell.rowIndex === rowIndex &&
                selectedCell.columnIndex === columnIndex;
              const address = `${String.fromCharCode(65 + columnIndex)}${rowIndex + 1}`;
              const displayValue = value === null ? "" : String(value);

              return (
                <td key={columnIndex} className="border border-[#aaa] p-0">
                  <button
                    type="button"
                    aria-label={`${address}, ${value === null ? "blank" : displayValue}`}
                    aria-pressed={isSelected}
                    onClick={() => setSelectedCell({ rowIndex, columnIndex })}
                    className="relative block h-[24px] w-[72px] border-0 bg-transparent text-[#111] aria-pressed:z-1 aria-pressed:outline-2 aria-pressed:outline-offset-0 aria-pressed:outline-worksheet-selection"
                  >
                    {displayValue}
                  </button>
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
