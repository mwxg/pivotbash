"use client";

import { useCallback, useEffect, useEffectEvent, useRef, useState, type ChangeEvent, type ClipboardEvent, type KeyboardEvent, type MouseEvent } from "react";
import { WorksheetRow, displayCellValue, getCellButton } from "./WorksheetRow";
import { readClipboardCells, writeClipboardCells } from "./clipboard";
import { canPasteCells, parseCellInput, type Cell, type CellPosition, type CellValue, type Sheet } from "./workbook";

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
  editable: boolean;
  autoFocus?: boolean;
  sheet: Sheet;
  onSave?: (pending?: CellPosition & { value: CellValue }) => void;
  onCellChange: (rowIndex: number, columnIndex: number, value: CellValue) => void;
  onWriteCells: (rowIndex: number, columnIndex: number, block: Cell[][], cutSource?: CellPosition) => void;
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

export function Worksheet({ sheet, editable = true, onCellChange, onWriteCells, onSave, autoFocus = false }: WorksheetProps) {
  const columns = sheet.cells[0] ?? [];

  const [{ selection, activeCell }, setSelectionState] = useState(() =>
    createSelectionState({ kind: "cell", cell: { rowIndex: 0, columnIndex: 0 } }),
  );
  const [edit, setEdit] = useState<CellEdit | null>(null);
  const [clipboardRange, setClipboardRange] = useState<ClipboardRange | null>(null);
  const [pasteMessage, setPasteMessage] = useState("");
  const restoreFocus = useRef(autoFocus);
  const saveEnabled = editable && Boolean(onSave);
  const save = useEffectEvent(() => {
    if (edit) {
      restoreFocus.current = true;
      setEdit(null);
      onSave?.({ rowIndex: edit.rowIndex, columnIndex: edit.columnIndex, value: parseCellInput(edit.draft) });
    } else {
      onSave?.();
    }
  });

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

  const handleDraftChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    const draft = event.currentTarget.value;
    setEdit((current) => current && { ...current, draft });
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
    if (!editable) return;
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
    if (!editable) {
      event.preventDefault();
      return;
    }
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
    if (edit || !editable) return;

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

  function handleCellClick(event: MouseEvent<HTMLTableElement>) {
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

  function handleEditorKeyDown(event: KeyboardEvent<HTMLTableElement>, { rowIndex, columnIndex }: CellEdit) {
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
        selectArea(
          { rowIndex: 0, columnIndex: 0 },
          { rowIndex: sheet.cells.length - 1, columnIndex: columns.length - 1 },
          activeCell,
        );
      }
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

    if (!editable) return;

    if (event.key === "Delete") {
      event.preventDefault();
      clearSelectedCells();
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
      <div className="isolate max-h-[70vh] overflow-auto scroll-pt-6 scroll-pl-8">
        <table
          aria-label="Worksheet"
          data-readonly={!editable}
          className="w-max border-collapse bg-worksheet data-[readonly=true]:[--worksheet-selection-color:var(--color-gray-500)]"
          onCopy={handleClipboardWrite}
          onCut={handleClipboardWrite}
          onPaste={handlePaste}
          onClick={handleCellClick}
          onDoubleClick={handleCellDoubleClick}
          onKeyDown={handleKeyDown}
          onBlur={(event) => {
            if (event.target instanceof HTMLInputElement && !restoreFocus.current) finishEdit(true, false);
          }}
        >
          <thead>
            <tr>
              <td className="sticky top-0 left-0 z-20 bg-worksheet" />
              {columns.map((_, columnIndex) => (
                <th
                  key={columnIndex}
                  scope="col"
                  className={`sticky top-0 z-10 h-6 text-center ${
                    columnIndex >= firstColumn && columnIndex <= lastColumn ? selectedColumnBackground : "bg-worksheet"
                  }`}
                >
                  {String.fromCharCode(65 + columnIndex)}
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
      <p role="status">{pasteMessage}</p>
    </>
  );
}
