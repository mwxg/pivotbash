"use client";

import { useCallback, useRef, useState, type ClipboardEvent } from "react";
import { readClipboardCells, writeClipboardCells } from "./clipboard";
import { canPasteCells, parseCellInput, type Cell, type CellAlignment, type CellPosition, type CellValue, type Sheet } from "./workbook";

type CellSelection =
  | { kind: "cell"; cell: CellPosition }
  | { kind: "range"; anchor: CellPosition; extent: CellPosition };
type SelectionState = { selection: CellSelection; activeCell: CellPosition };
type CellEdit = CellPosition & { draft: string };
type CellBounds = { firstRow: number; lastRow: number; firstColumn: number; lastColumn: number };
type ClipboardRange =
  | { kind: "copy"; bounds: CellBounds }
  | { kind: "cut"; bounds: CellBounds; cutId: string };

type WorksheetProps = {
  sheet: Sheet;
  onCellChange: (rowIndex: number, columnIndex: number, value: CellValue) => void;
  onWriteCells: (rowIndex: number, columnIndex: number, block: Cell[][], cutSource?: CellPosition) => void;
};

const cellClass = "absolute inset-0 block h-full w-full border-0 bg-transparent px-px whitespace-pre text-[#111] focus:outline-none";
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

function createSelectionState(
  selection: CellSelection,
  activeCell = selection.kind === "cell" ? selection.cell : selection.anchor,
): SelectionState {
  return { selection, activeCell };
}

function outlineEdges(bounds: CellBounds, rowIndex: number, columnIndex: number): string {
  const { firstRow, lastRow, firstColumn, lastColumn } = bounds;
  if (rowIndex < firstRow || rowIndex > lastRow || columnIndex < firstColumn || columnIndex > lastColumn) return "";

  return [
    rowIndex === firstRow && "border-t-2",
    rowIndex === lastRow && "border-b-2",
    columnIndex === firstColumn && "border-l-2",
    columnIndex === lastColumn && "border-r-2",
  ].filter(Boolean).join(" ");
}

export function Worksheet({ sheet, onCellChange, onWriteCells }: WorksheetProps) {
  const columns = sheet.cells[0] ?? [];

  const [{ selection, activeCell }, setSelectionState] = useState(() =>
    createSelectionState({ kind: "cell", cell: { rowIndex: 0, columnIndex: 0 } }),
  );
  const [edit, setEdit] = useState<CellEdit | null>(null);
  const [clipboardRange, setClipboardRange] = useState<ClipboardRange | null>(null);
  const [pasteMessage, setPasteMessage] = useState("");
  const restoreFocus = useRef(false);
  const selectionStart = selection.kind === "cell" ? selection.cell : selection.anchor;
  const selectionEnd = selection.kind === "cell" ? selection.cell : selection.extent;
  const firstRow = Math.min(selectionStart.rowIndex, selectionEnd.rowIndex);
  const lastRow = Math.max(selectionStart.rowIndex, selectionEnd.rowIndex);
  const firstColumn = Math.min(selectionStart.columnIndex, selectionEnd.columnIndex);
  const lastColumn = Math.max(selectionStart.columnIndex, selectionEnd.columnIndex);
  const selectionBounds = { firstRow, lastRow, firstColumn, lastColumn };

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

  function selectCell(rowIndex: number, columnIndex: number) {
    setPasteMessage("");
    setSelectionState(createSelectionState({ kind: "cell", cell: { rowIndex, columnIndex } }));
  }

  function selectArea(anchor: CellPosition, extent: CellPosition, focusedCell = anchor) {
    const selection: CellSelection =
      anchor.rowIndex === extent.rowIndex && anchor.columnIndex === extent.columnIndex
        ? { kind: "cell", cell: anchor }
        : { kind: "range", anchor, extent };
    setSelectionState(createSelectionState(selection, focusedCell));
  }

  function startEdit(rowIndex: number, columnIndex: number, draft: string) {
    selectCell(rowIndex, columnIndex);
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
    selectCell(nextRow, nextColumn);
    return true;
  }

  function extendSelection(direction: CellPosition) {
    const rowIndex = selectionEnd.rowIndex + direction.rowIndex;
    const columnIndex = selectionEnd.columnIndex + direction.columnIndex;
    if (!sheet.cells[rowIndex]?.[columnIndex]) return;

    if (edit) finishEdit(true, true);

    selectArea(selectionStart, { rowIndex, columnIndex }, activeCell);
  }

  function getSelectedCells() {
    return sheet.cells.slice(firstRow, lastRow + 1)
      .map((row) => row.slice(firstColumn, lastColumn + 1));
  }

  function clearSelectedCells() {
    const cleared = getSelectedCells().map((row) =>
      row.map(({ alignment }) => ({ value: null, alignment })),
    );
    onWriteCells(firstRow, firstColumn, cleared);
  }

  function handleClipboardWrite(event: ClipboardEvent<HTMLTableElement>) {
    if (edit) return;

    const block = getSelectedCells();
    if (!block[0]?.length) return;

    if (event.type === "cut") {
      const cutId = crypto.randomUUID();
      writeClipboardCells(event.clipboardData, { kind: "cut", block, cutId });
      setClipboardRange({ kind: "cut", bounds: selectionBounds, cutId });
    } else {
      writeClipboardCells(event.clipboardData, { kind: "copy", block });
      setClipboardRange({ kind: "copy", bounds: selectionBounds });
    }
    event.preventDefault();
  }

  function handlePaste(event: ClipboardEvent<HTMLTableElement>) {
    if (edit) return;

    const payload = readClipboardCells(event.clipboardData);
    if (!payload) return;
    event.preventDefault();

    const { block } = payload;
    const { rowIndex, columnIndex } = activeCell;
    if (!canPasteCells(sheet, rowIndex, columnIndex, block)) {
      setPasteMessage("The clipboard cells do not fit at this location.");
      return;
    }

    const pasteEnd = {
      rowIndex: rowIndex + block.length - 1,
      columnIndex: columnIndex + block[0].length - 1,
    };

    setPasteMessage("");
    if (payload.kind === "cut" && clipboardRange?.kind === "cut" && payload.cutId === clipboardRange.cutId) {
      onWriteCells(rowIndex, columnIndex, block, {
        rowIndex: clipboardRange.bounds.firstRow,
        columnIndex: clipboardRange.bounds.firstColumn,
      });
      setClipboardRange(null);
    } else {
      onWriteCells(rowIndex, columnIndex, block);
      if (clipboardRange?.kind === "copy") {
        const { firstRow, lastRow, firstColumn, lastColumn } = clipboardRange.bounds;
        if (
          rowIndex <= lastRow && pasteEnd.rowIndex >= firstRow &&
          columnIndex <= lastColumn && pasteEnd.columnIndex >= firstColumn
        ) {
          setClipboardRange(null);
        }
      }
    }

    selectArea(activeCell, pasteEnd);
  }

  return (
    <>
      <table
        aria-label="Worksheet"
        className="w-max border-collapse"
        onCopy={handleClipboardWrite}
        onCut={handleClipboardWrite}
        onPaste={handlePaste}
      >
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
                const isActive = activeCell.rowIndex === rowIndex && activeCell.columnIndex === columnIndex;
                const isSelected =
                  rowIndex >= firstRow && rowIndex <= lastRow &&
                  columnIndex >= firstColumn && columnIndex <= lastColumn;
                const selectedEdges = outlineEdges(selectionBounds, rowIndex, columnIndex);
                const clipboardEdges = clipboardRange ? outlineEdges(clipboardRange.bounds, rowIndex, columnIndex) : "";
                const address = `${String.fromCharCode(65 + columnIndex)}${rowIndex + 1}`;
                const displayValue = value === null ? "" : String(value);
                const alignedCellClass = `${cellClass} ${alignmentClasses[alignment]}`;
                const cellEdit = edit?.rowIndex === rowIndex && edit.columnIndex === columnIndex
                  ? edit
                  : null;

                return (
                  <td
                    key={columnIndex}
                    className={`border border-[#aaa] p-0${isSelected && !isActive ? " bg-gray-200" : ""}`}
                  >
                    <div className="relative">
                      {selectedEdges && (
                        <span
                          aria-hidden="true"
                          className={`pointer-events-none absolute -inset-0.5 z-1 border-worksheet-selection ${selectedEdges}`}
                        />
                      )}
                    {clipboardEdges && (
                        <span
                          aria-hidden="true"
                        className={`pointer-events-none absolute -inset-[5px] z-2 border-dashed border-worksheet-selection ${clipboardEdges}`}
                        />
                      )}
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
                              if (event.shiftKey) extendSelection(direction);
                              else moveSelection(rowIndex, columnIndex, direction);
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
                          className={alignedCellClass}
                        />
                      ) : (
                        <button
                          ref={isActive ? focusSelectedCell : undefined}
                          type="button"
                          tabIndex={isActive ? 0 : -1}
                          aria-label={`${address}, ${value === null ? "blank" : displayValue}`}
                          aria-pressed={isSelected}
                          onClick={(event) => {
                            selectCell(rowIndex, columnIndex);
                            event.currentTarget.focus();
                          }}
                          onDoubleClick={() => startEdit(rowIndex, columnIndex, displayValue)}
                          onKeyDown={(event) => {
                            if (
                              !isActive || event.ctrlKey || event.metaKey || event.altKey ||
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

                            if (event.key === "Escape") {
                              setClipboardRange(null);
                              return;
                            }

                            const direction = event.key === "Enter"
                              ? (event.shiftKey ? up : down)
                              : arrowDirections.get(event.key);
                            if (direction) {
                              event.preventDefault();
                              if (event.shiftKey && event.key !== "Enter") extendSelection(direction);
                              else moveSelection(rowIndex, columnIndex, direction);
                              return;
                            }

                            if (event.key === "Delete") {
                              event.preventDefault();
                              clearSelectedCells();
                              return;
                            }

                            if (event.key === "Backspace" || Array.from(event.key).length === 1) {
                              event.preventDefault();
                              startEdit(rowIndex, columnIndex, event.key === "Backspace" ? "" : event.key);
                            }
                          }}
                          className={`${alignedCellClass} overflow-hidden`}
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
      <p role="status">{pasteMessage}</p>
    </>
  );
}
