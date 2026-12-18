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
    <table aria-label="Worksheet" style={{ borderCollapse: "collapse" }}>
      <thead>
        <tr>
          <td />
          {columns.map((_, columnIndex) => (
            <th key={columnIndex} scope="col">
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
                <td key={columnIndex} style={{ border: "1px solid #aaa", padding: 0 }}>
                  <button
                    type="button"
                    aria-label={`${address}, ${value === null ? "blank" : displayValue}`}
                    aria-pressed={isSelected}
                    onClick={() => setSelectedCell({ rowIndex, columnIndex })}
                    style={{
                      display: "block",
                      width: 72,
                      height: 24,
                      border: 0,
                      background: "transparent",
                      position: "relative",
                      zIndex: isSelected ? 1 : undefined,
                      outline: isSelected ? "2px solid var(--worksheet-selection-color)" : undefined,
                      outlineOffset: isSelected ? 0 : undefined,
                      color: "#111",
                    }}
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
