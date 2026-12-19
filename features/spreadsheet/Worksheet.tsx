"use client";

import { useCallback, useEffect, useEffectEvent, type ChangeEvent, type ClipboardEvent, type KeyboardEvent, type MouseEvent } from "react";
import { WorksheetRow, displayCellValue, getCellButton } from "./WorksheetRow";
import { readClipboardCells, writeClipboardCells } from "./clipboard";
import { useWorksheetContext } from "./WorksheetContext";
import { useMouseSelection } from "./useMouseSelection";
import { columnLabel, type CellPosition } from "./workbook";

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

export function Worksheet() {
  const controller = useWorksheetContext();
  const handleMouseDown = useMouseSelection(controller);
  const { state, actions, focusSelectedCell, finishEditOnBlur } = controller;
  const { sheet, editable, activeCell, edit, clipboardRange, pasteMessage, saveEnabled } = state;
  const { firstRow, lastRow, firstColumn, lastColumn } = state.selectionBounds;
  const { selectCell, startEdit, finishEdit, moveSelection, extendSelection, updateDraft } = actions;
  const columns = sheet.cells[0] ?? [];
  const save = useEffectEvent(actions.save);

  useEffect(() => {
    if (!saveEnabled) return;

    function handleSave(event: globalThis.KeyboardEvent) {
      if (!event.ctrlKey || event.altKey || event.shiftKey || event.key.toLowerCase() !== "s") return;
      event.preventDefault();
      if (!event.repeat && !event.isComposing) save();
    }

    window.addEventListener("keydown", handleSave);
    return () => window.removeEventListener("keydown", handleSave);
  }, [saveEnabled]);

  const focusEditor = useCallback((input: HTMLInputElement | null) => {
    if (input) {
      input.focus();
      const end = input.value.length;
      input.setSelectionRange(end, end);
    }
  }, []);

  const handleDraftChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    updateDraft(event.currentTarget.value);
  }, [updateDraft]);

  function handleClipboardWrite(event: ClipboardEvent<HTMLTableElement>) {
    if (!editable) {
      event.preventDefault();
      return;
    }
    const write = actions.prepareClipboardWrite(event.type === "cut" ? "cut" : "copy");
    if (!write) return;

    writeClipboardCells(event.clipboardData, write.payload);
    write.markWritten();
    event.preventDefault();
  }

  function handlePaste(event: ClipboardEvent<HTMLTableElement>) {
    if (edit || !editable) return;

    const payload = readClipboardCells(event.clipboardData);
    if (!payload) return;
    event.preventDefault();
    actions.pasteBlock(payload);
  }

  function handleCellClick(event: MouseEvent<HTMLTableElement>) {
    if (event.target instanceof HTMLButtonElement && event.target.dataset.header) {
      const { header, index } = event.target.dataset;
      const target = Number(index);
      const first = header === "row"
        ? { rowIndex: target, columnIndex: 0 }
        : { rowIndex: 0, columnIndex: target };
      const anchor = event.shiftKey ? activeCell : first;
      if (header === "row") actions.selectRow(anchor.rowIndex, target, anchor);
      else actions.selectColumn(anchor.columnIndex, target, anchor);

      // Keep keyboard shortcuts on the grid without scrolling back to A or 1.
      event.currentTarget.tBodies[0].rows[anchor.rowIndex].cells[anchor.columnIndex + 1]
        .querySelector("button")?.focus({ preventScroll: true });
      return;
    }

    // preserve keyboard and assistive clicks without collapsing a mouse drag
    if (event.detail !== 0) return;
    const cell = getCellButton(event.target);
    if (!cell) return;

    const { rowIndex, columnIndex } = cell.position;
    selectCell(rowIndex, columnIndex);
    cell.button.focus();
  }

  function handleCellDoubleClick(event: MouseEvent<HTMLTableElement>) {
    const cell = getCellButton(event.target);
    if (!cell) return;

    const { rowIndex, columnIndex } = cell.position;
    startEdit(rowIndex, columnIndex, displayCellValue(sheet.cells[rowIndex][columnIndex].value));
  }

  function handleEditorKeyDown(event: KeyboardEvent<HTMLTableElement>, { rowIndex, columnIndex }: CellPosition) {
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
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTableElement>) {
    if (event.nativeEvent.isComposing) return;
    if (edit && event.target instanceof HTMLInputElement) {
      handleEditorKeyDown(event, edit);
      return;
    }

    const cell = getCellButton(event.target);
    if (!cell || event.altKey) return;
    const { rowIndex, columnIndex } = cell.position;
    if (rowIndex !== activeCell.rowIndex || columnIndex !== activeCell.columnIndex) return;

    if (event.ctrlKey || event.metaKey) {
      if (!event.shiftKey && event.key.toLowerCase() === "a") {
        event.preventDefault();
        actions.selectAll();
      } else if (event.ctrlKey && !event.metaKey && !event.shiftKey && event.key === " ") {
        event.preventDefault();
        actions.selectColumn();
      }
      return;
    }

    if (event.shiftKey && event.key === " ") {
      event.preventDefault();
      actions.selectRow();
      return;
    }

    if (event.key === "Tab") {
      if (moveSelection(rowIndex, columnIndex, event.shiftKey ? left : right)) {
        event.preventDefault();
      }
      return;
    }

    if (event.key === "Escape") {
      actions.clearClipboard();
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

    if (!editable) return;

    if (event.key === "Delete") {
      event.preventDefault();
      actions.clearContents();
    } else if (event.key === "Backspace" || Array.from(event.key).length === 1) {
      event.preventDefault();
      startEdit(rowIndex, columnIndex, event.key === "Backspace" ? "" : event.key);
    }
  }

  const clipboardBounds = clipboardRange?.bounds;
  const selectedColumnBackground = firstRow === 0 && lastRow === sheet.cells.length - 1
    ? "bg-worksheet-selection-header"
    : "bg-range-fill";

  return (
    <>
      <div className="isolate min-h-32 flex-1 overflow-auto scroll-pt-6 scroll-pl-8">
        <table
          aria-label="Worksheet"
          data-readonly={!editable}
          className="w-max border-collapse bg-worksheet data-[readonly=true]:[--worksheet-selection-color:var(--color-gray-500)]"
          onCopy={handleClipboardWrite}
          onCut={handleClipboardWrite}
          onPaste={handlePaste}
          onMouseDown={handleMouseDown}
          onClick={handleCellClick}
          onDoubleClick={handleCellDoubleClick}
          onKeyDown={handleKeyDown}
          onBlur={(event) => {
            if (event.target instanceof HTMLInputElement) finishEditOnBlur();
          }}
        >
          <thead>
            <tr>
              <td className="sticky top-0 left-0 z-40 bg-worksheet" />
              {columns.map((_, columnIndex) => (
                <th
                  key={columnIndex}
                  scope="col"
                  className={`sticky top-0 z-30 h-6 text-center ${
                    columnIndex >= firstColumn && columnIndex <= lastColumn
                      ? `${selectedColumnBackground} after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:border-b-2 after:border-worksheet-selection`
                      : "bg-worksheet"
                  }`}
                >
                  <button
                    type="button"
                    tabIndex={-1}
                    data-header="column"
                    data-index={columnIndex}
                    aria-label={`Select column ${columnLabel(columnIndex)}`}
                    className="block h-full w-full cursor-pointer select-none hover:bg-nav-highlight"
                  >
                    {columnLabel(columnIndex)}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sheet.cells.map((row, rowIndex) => {
              const inSelection = rowIndex >= firstRow && rowIndex <= lastRow;
              const rowClipboard = clipboardBounds &&
                rowIndex >= clipboardBounds.firstRow && rowIndex <= clipboardBounds.lastRow
                ? clipboardBounds
                : undefined;
              const rowEdit = edit?.rowIndex === rowIndex ? edit : null;

              return (
                <WorksheetRow
                  key={rowIndex}
                  row={row}
                  rowIndex={rowIndex}
                  activeColumn={activeCell.rowIndex === rowIndex ? activeCell.columnIndex : undefined}
                  selectedFirst={inSelection ? firstColumn : undefined}
                  selectedLast={inSelection ? lastColumn : undefined}
                  selectedTop={rowIndex === firstRow}
                  selectedBottom={rowIndex === lastRow}
                  clipboardFirst={rowClipboard?.firstColumn}
                  clipboardLast={rowClipboard?.lastColumn}
                  clipboardTop={rowIndex === rowClipboard?.firstRow}
                  clipboardBottom={rowIndex === rowClipboard?.lastRow}
                  editColumn={rowEdit?.columnIndex}
                  draft={rowEdit?.draft}
                  focusEditor={focusEditor}
                  focusSelectedCell={focusSelectedCell}
                  onDraftChange={handleDraftChange}
                />
              );
            })}
          </tbody>
        </table>
      </div>
      {editable && (
        <p role="status" className="min-h-7 shrink-0 border-t border-divider bg-panel px-2 py-1 text-sm text-muted">
          {pasteMessage}
        </p>
      )}
    </>
  );
}
