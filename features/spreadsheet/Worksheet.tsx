"use client";

import { useCallback, useRef, useState } from "react";
import { parseCellInput, type CellAlignment, type CellValue, type Sheet } from "./workbook";

type CellPosition = { rowIndex: number; columnIndex: number };
type CellEdit = CellPosition & { draft: string };

type WorksheetProps = {
  sheet: Sheet;
  onCellChange: (rowIndex: number, columnIndex: number, value: CellValue) => void;
};

const cellClass = "absolute inset-0 block h-full w-full border-0 bg-transparent px-px whitespace-pre text-[#111]";
const selectionClass = "z-1 outline-2 outline-offset-0 outline-worksheet-selection";
const alignmentClasses: Record<CellAlignment, string> = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
};
const up = { rowIndex: -1, columnIndex: 0 };
const down = { rowIndex: 1, columnIndex: 0 };
const left = { rowIndex: 0, columnIndex: -1 };
const right = { rowIndex: 0, columnIndex: 1 };
const arrowDirections = new Map<string, CellPosition>([
  ["ArrowUp", up],
  ["ArrowDown", down],
  ["ArrowLeft", left],
  ["ArrowRight", right],
]);

export function Worksheet({ sheet, onCellChange }: WorksheetProps) {
  const columns = sheet.cells[0] ?? [];

  const [selectedCell, setSelectedCell] = useState<CellPosition>({
    rowIndex: 0,
    columnIndex: 0,
  });
  const [edit, setEdit] = useState<CellEdit | null>(null);
  const restoreFocus = useRef(false);

  const focusEditor = useCallback((input: HTMLInputElement | null) => {
    if (input) {
      input.focus();
      const end = input.value.length;
      input.setSelectionRange(end, end);
    }
  }, []);

  const focusSelectedCell = useCallback((button: HTMLButtonElement | null) => {
    if (button && restoreFocus.current) {
      restoreFocus.current = false;
      button.focus();
    }
  }, []);

  function startEdit(rowIndex: number, columnIndex: number, draft: string) {
    setSelectedCell({ rowIndex, columnIndex });
    setEdit({ rowIndex, columnIndex, draft });
  }

  function finishEdit(commit: boolean, returnFocus: boolean) {
    if (!edit) return;

    restoreFocus.current = returnFocus;
    if (commit) {
      onCellChange(edit.rowIndex, edit.columnIndex, parseCellInput(edit.draft));
    }
    setEdit(null);
  }

  function moveSelection(rowIndex: number, columnIndex: number, direction: CellPosition) {
    const nextRow = rowIndex + direction.rowIndex;
    const nextColumn = columnIndex + direction.columnIndex;
    if (!sheet.cells[nextRow]?.[nextColumn]) return false;

    if (edit) finishEdit(true, true);
    restoreFocus.current = true;
    setSelectedCell({ rowIndex: nextRow, columnIndex: nextColumn });
    return true;
  }

  return (
    <table aria-label="Worksheet" className="w-max border-collapse">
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
            {row.map(({ value, alignment }, columnIndex) => {
              const isSelected =
                selectedCell.rowIndex === rowIndex &&
                selectedCell.columnIndex === columnIndex;
              const address = `${String.fromCharCode(65 + columnIndex)}${rowIndex + 1}`;
              const displayValue = value === null ? "" : String(value);
              const alignedCellClass = `${cellClass} ${alignmentClasses[alignment]}`;
              const cellEdit = edit?.rowIndex === rowIndex && edit.columnIndex === columnIndex
                ? edit
                : null;

              return (
                <td key={columnIndex} className="border border-[#aaa] p-0">
                  <div className="relative">
                    <span aria-hidden="true" className="invisible block h-[24px] min-w-[72px] px-px whitespace-pre">
                      {cellEdit?.draft ?? displayValue}
                    </span>
                    {cellEdit ? (
                      <input
                        ref={focusEditor}
                        type="text"
                        aria-label={`Edit ${address}`}
                        value={cellEdit.draft}
                        onChange={(event) => setEdit({ ...cellEdit, draft: event.target.value })}
                        onBlur={() => {
                          if (!restoreFocus.current) finishEdit(true, false);
                        }}
                        onKeyDown={(event) => {
                          if (event.nativeEvent.isComposing) return;
                          const direction = arrowDirections.get(event.key);
                          if (direction) {
                            event.preventDefault();
                            moveSelection(rowIndex, columnIndex, direction);
                          } else if (event.key === "Enter") {
                            event.preventDefault();
                            const moved = moveSelection(rowIndex, columnIndex, event.shiftKey ? up : down);
                            if (!moved) finishEdit(true, true);
                          } else if (event.key === "Tab" && !event.ctrlKey && !event.metaKey && !event.altKey) {
                            if (moveSelection(rowIndex, columnIndex, event.shiftKey ? left : right)) {
                              event.preventDefault();
                            }
                          } else if (event.key === "Escape") {
                            event.preventDefault();
                            finishEdit(false, true);
                          }
                        }}
                        className={`${alignedCellClass} ${selectionClass}`}
                      />
                    ) : (
                      <button
                        ref={isSelected ? focusSelectedCell : undefined}
                        type="button"
                        tabIndex={isSelected ? 0 : -1}
                        aria-label={`${address}, ${value === null ? "blank" : displayValue}`}
                        aria-pressed={isSelected}
                        onClick={(event) => {
                          setSelectedCell({ rowIndex, columnIndex });
                          event.currentTarget.focus();
                        }}
                        onDoubleClick={() => startEdit(rowIndex, columnIndex, displayValue)}
                        onKeyDown={(event) => {
                          if (
                            !isSelected || event.ctrlKey || event.metaKey || event.altKey ||
                            event.nativeEvent.isComposing
                          ) {
                            return;
                          }

                          if (event.key === "Tab") {
                            if (moveSelection(rowIndex, columnIndex, event.shiftKey ? left : right)) {
                              event.preventDefault();
                            }
                            return;
                          }

                          const direction = event.key === "Enter"
                            ? (event.shiftKey ? up : down)
                            : event.shiftKey ? undefined : arrowDirections.get(event.key);
                          if (direction) {
                            event.preventDefault();
                            moveSelection(rowIndex, columnIndex, direction);
                            return;
                          }

                          if (event.key === "Backspace" || Array.from(event.key).length === 1) {
                            event.preventDefault();
                            startEdit(rowIndex, columnIndex, event.key === "Backspace" ? "" : event.key);
                          }
                        }}
                        className={`${alignedCellClass}${isSelected ? ` ${selectionClass}` : ""}`}
                      >
                        {displayValue}
                      </button>
                    )}
                  </div>
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
