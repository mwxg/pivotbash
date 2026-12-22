"use client";

import { memo, useCallback, useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, type ChangeEvent, type ClipboardEvent, type KeyboardEvent, type MouseEvent } from "react";
import { FormulaBar } from "./FormulaBar";
import { isEntryShortcut } from "./entry";
import { FunctionAutocomplete } from "./FunctionAutocomplete";
import { useFunctionAutocomplete } from "./useFunctionAutocomplete";
import { editorArrow } from "./editing/keyboard-point";
import { worksheetReferences } from "./editing/reference-highlighting";
import { revealReference } from "./editing/reveal-reference";
import { parseRange } from "./ranges";
import { currentRegion, dataBoundary, isRegionShortcut, pageTarget, selectAllTarget, worksheetBoundary } from "./navigation";
import { WorksheetRow, getCellButton } from "./WorksheetRow";
import { useSelectionButtons } from "./rendering/useSelectionButtons";
import { WorksheetOverlays } from "./rendering/WorksheetOverlays";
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

export function Worksheet({ validationRanges, showFormulaBar }: { validationRanges?: string[]; showFormulaBar: boolean }) {
  const controller = useWorksheetContext();
  const autocomplete = useFunctionAutocomplete(controller);
  const handleSelection = useMouseSelection(controller);
  const { state, actions, editorSelection, focusSelectedCell, finishEditOnBlur } = controller;
  const { sheet, editable, activeCell, selection, edit, clipboardRange, saveEnabled } = state;
  const selectionEnd = selection.kind === "range" ? selection.extent : activeCell;
  const { firstRow, lastRow, firstColumn, lastColumn } = state.selectionBounds;
  const { startEdit, finishEdit, moveSelection, extendSelection, updateDraft } = actions;
  const columns = sheet.cells[0] ?? [];
  const highlights = useMemo(() => {
    if (editable) return undefined;
    if (!validationRanges) return "all";
    return validationRanges.map(parseRange).filter(range => range !== null);
  }, [editable, validationRanges]);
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

  const formulaInput = useRef<HTMLInputElement>(null);
  const cellEditor = useRef<HTMLInputElement>(null);
  const table = useRef<HTMLTableElement>(null);
  const revealKeyboardPoint = useRef(false);

  // The new draft can resize its column. Measure after rendering and leave mouse scrolling alone.
  useLayoutEffect(() => {
    if (!revealKeyboardPoint.current) return;
    revealKeyboardPoint.current = false;
    if (table.current && edit?.mode === "point") revealReference(table.current, edit.point.extent);
  }, [edit]);

  const focusEditor = useCallback((input: HTMLInputElement | null) => {
    cellEditor.current = input;
    if (input && document.activeElement !== formulaInput.current) {
      input.focus();
      const end = input.value.length;
      input.setSelectionRange(end, end);
      editorSelection.capture(input);
    }
  }, [editorSelection]);

  const handleDraftChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    editorSelection.capture(event.currentTarget);
    updateDraft(event.currentTarget.value);
  }, [editorSelection, updateDraft]);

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

  function handleCellDoubleClick(event: MouseEvent<HTMLTableElement>) {
    // Both presses already selected a reference. Keep editing the original cell.
    if (edit?.mode === "point") return;
    const cell = getCellButton(event.target);
    if (!cell) return;

    const { rowIndex, columnIndex } = cell.position;
    startEdit(rowIndex, columnIndex);
  }

  function handleEditorKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (!edit || event.metaKey || event.altKey) return;
    if (event.ctrlKey && !arrowDirections.has(event.key)) return;
    const { rowIndex, columnIndex } = edit;
    if (event.key === "F4" && !event.shiftKey) {
      event.preventDefault();
      if (!event.repeat) actions.lockReference();
      return;
    }
    if (event.key === "F2" && !event.shiftKey) {
      event.preventDefault();
      startEdit(rowIndex, columnIndex);
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      finishEdit(false, true);
      return;
    }

    let direction: CellPosition | undefined;
    if (event.key === "Enter") direction = event.shiftKey ? up : down;
    else if (event.key === "Tab") direction = event.shiftKey ? left : right;
    else {
      direction = arrowDirections.get(event.key);
      if (!direction) return;
      const result = editorArrow(sheet, edit, editorSelection.read(), direction, event.shiftKey, event.ctrlKey);
      if (result === "native") return;
      if (result !== "commit") {
        event.preventDefault();
        if (result !== "blocked") {
          revealKeyboardPoint.current = actions.pointAt(result.anchor, result.extent);
        }
        return;
      }
    }

    // Commit in place when the requested move would leave the worksheet.
    event.preventDefault();
    if (!moveSelection(rowIndex, columnIndex, direction)) finishEdit(true, true);
  }

  function navigate(target: CellPosition, extend: boolean, pageScroll = 0) {
    const destination = extend ? extendSelection(target) : target;
    if (!destination) return;
    const grid = table.current;
    if (grid) {
      // A shortened page jump only needs to reveal the constrained destination.
      if (pageScroll && grid.parentElement && destination.rowIndex === target.rowIndex) {
        grid.parentElement.scrollTop += pageScroll;
      }
      revealReference(grid, destination);
    }
    if (!extend) actions.moveTo(destination);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (editable && event.ctrlKey && !event.altKey && !event.metaKey && !event.shiftKey) {
      const key = event.key.toLowerCase();
      if (key === "d" || key === "r") {
        // Suppress bookmark/reload even when a draft or composition prevents filling.
        event.preventDefault();
        if (edit || event.repeat || event.nativeEvent.isComposing) return;
        if (key === "d") actions.fillDown();
        else actions.fillRight();
        return;
      }
    }
    if (event.nativeEvent.isComposing) return;
    if (edit && event.target instanceof HTMLInputElement) {
      if (isEntryShortcut(event)) {
        event.preventDefault();
        if (!event.repeat) actions.commitEntry();
        return;
      }
      if (autocomplete.handleKey(event)) return;
      handleEditorKeyDown(event);
      return;
    }

    const cell = getCellButton(event.target);
    if (!cell) return;
    const { rowIndex, columnIndex } = cell.position;
    if (rowIndex !== activeCell.rowIndex || columnIndex !== activeCell.columnIndex) return;
    if (event.altKey) {
      if (editable && !edit && !event.ctrlKey && !event.metaKey && !event.shiftKey &&
          (event.key === "=" || event.code === "Equal")) {
        event.preventDefault();
        if (!event.repeat) actions.autoSum();
      }
      return;
    }

    const origin = event.shiftKey ? selectionEnd : activeCell;
    if (!event.ctrlKey && !event.metaKey && (event.key === "PageUp" || event.key === "PageDown")) {
      event.preventDefault();
      const grid = table.current;
      if (!grid?.parentElement) return;
      const page = pageTarget(grid, origin, event.key);
      if (page) navigate(page.target, event.shiftKey, page.scrollBy);
      return;
    }

    const boundary = !event.metaKey && worksheetBoundary(sheet, origin, event.key, event.ctrlKey);
    if (boundary) {
      event.preventDefault();
      navigate(boundary, event.shiftKey);
      return;
    }

    if (event.ctrlKey || event.metaKey) {
      const arrow = arrowDirections.get(event.key);
      const regionOnly = isRegionShortcut(event);
      if (event.ctrlKey && !event.metaKey && arrow) {
        event.preventDefault();
        navigate(dataBoundary(sheet, origin, arrow), event.shiftKey);
      } else if (regionOnly || (!event.shiftKey && event.key.toLowerCase() === "a")) {
        event.preventDefault();
        if (event.repeat || edit) return;
        const target = regionOnly
          ? currentRegion(sheet, activeCell)
          : selectAllTarget(sheet, activeCell, state.selectionBounds);
        if (!target) return;
        if (target === "sheet") actions.selectAll();
        else actions.selectArea(
          { rowIndex: target.firstRow, columnIndex: target.firstColumn },
          { rowIndex: target.lastRow, columnIndex: target.lastColumn },
          activeCell,
        );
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
      if (event.shiftKey && event.key !== "Enter") {
        extendSelection({
          rowIndex: selectionEnd.rowIndex + direction.rowIndex,
          columnIndex: selectionEnd.columnIndex + direction.columnIndex,
        });
      } else moveSelection(rowIndex, columnIndex, direction);
      return;
    }

    if (!editable) return;

    if (event.key === "F2" && !event.shiftKey) {
      event.preventDefault();
      startEdit(rowIndex, columnIndex);
    } else if (event.key === "Delete") {
      event.preventDefault();
      actions.clearContents();
    } else if (event.key === "Backspace" || Array.from(event.key).length === 1) {
      event.preventDefault();
      startEdit(rowIndex, columnIndex, event.key === "Backspace" ? "" : event.key);
    }
  }

  const references = useMemo(
    () => worksheetReferences(edit, sheet.cells.length, columns.length),
    [edit, sheet.cells.length, columns.length],
  );
  const wholeRows = firstColumn === 0 && lastColumn === columns.length - 1;
  const buttons = useSelectionButtons(table, state.selectionBounds, activeCell, focusSelectedCell);

  return (
    <>
      {editable && showFormulaBar && (
        <FormulaBar inputRef={formulaInput} cellEditorRef={cellEditor} onKeyDown={handleKeyDown} {...autocomplete.composition} />
      )}
      {autocomplete.menu && <FunctionAutocomplete {...autocomplete.menu} />}
      <div
        data-readonly={!editable}
        className="relative isolate min-h-32 flex-1 overflow-auto scroll-pt-6 scroll-pl-8 data-[readonly=true]:[--worksheet-selection-color:var(--color-gray-500)]"
      >
        <table
          ref={table}
          {...autocomplete.composition}
          aria-label="Worksheet"
          className="w-max border-collapse bg-worksheet"
          onCopy={handleClipboardWrite}
          onCut={handleClipboardWrite}
          onPaste={handlePaste}
          onMouseDown={handleSelection}
          onClick={handleSelection}
          onDoubleClick={handleCellDoubleClick}
          onKeyDown={handleKeyDown}
          onBlur={(event) => {
            if (event.target instanceof HTMLInputElement &&
                (!event.relatedTarget || event.relatedTarget !== formulaInput.current)) finishEditOnBlur();
          }}
        >
          <ColumnHeaders
            count={columns.length}
            firstColumn={firstColumn}
            lastColumn={lastColumn}
            whole={firstRow === 0 && lastRow === sheet.cells.length - 1}
          />
          <tbody>
            {sheet.cells.map((row, rowIndex) => {
              const inSelection = rowIndex >= firstRow && rowIndex <= lastRow;
              const rowEdit = edit?.rowIndex === rowIndex ? edit : null;

              return (
                <WorksheetRow
                  key={rowIndex}
                  highlights={highlights}
                  row={row}
                  rowIndex={rowIndex}
                  activeColumn={activeCell.rowIndex === rowIndex ? activeCell.columnIndex : undefined}
                  selection={!inSelection ? "none" : wholeRows ? "whole" : "partial"}
                  editColumn={rowEdit?.columnIndex}
                  draft={rowEdit?.draft}
                  focusEditor={focusEditor}
                  captureSelection={editorSelection.capture}
                  {...buttons}
                  onDraftChange={handleDraftChange}
                />
              );
            })}
          </tbody>
        </table>
        <WorksheetOverlays
          table={table}
          bounds={state.selectionBounds}
          activeCell={activeCell}
          clipboard={clipboardRange?.bounds}
          references={references}
        />
      </div>
    </>
  );
}

const ColumnHeaders = memo(function ColumnHeaders({ count, firstColumn, lastColumn, whole }: {
  count: number;
  firstColumn: number;
  lastColumn: number;
  whole: boolean;
}) {
  const selectedColumnBackground = whole
    ? "bg-worksheet-selection-header"
    : "bg-range-fill";

  return (
    <thead>
      <tr>
        <td className="sticky top-0 left-0 z-40 bg-worksheet">
          <button
            type="button"
            tabIndex={-1}
            data-header="all"
            aria-label="Select entire worksheet"
            className="flex h-6 w-full items-end justify-end p-1 hover:bg-nav-highlight"
          >
            <span aria-hidden className="pointer-events-none border-b-12 border-l-12 border-b-muted border-l-transparent" />
          </button>
        </td>
        {Array.from({ length: count }, (_, columnIndex) => (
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
              className="block h-full w-full select-none hover:bg-nav-highlight"
            >
              {columnLabel(columnIndex)}
            </button>
          </th>
        ))}
      </tr>
    </thead>
  );
});
