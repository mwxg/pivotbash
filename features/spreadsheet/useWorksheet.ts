import { useCallback, useRef, useState } from "react";
import type { CellClipboard } from "./clipboard";
import { canPasteCells, displayCellValue, editCell, type Cell, type CellPosition, type Sheet } from "./workbook";

type CellSelection =
  | { kind: "cell"; cell: CellPosition }
  | { kind: "range"; anchor: CellPosition; extent: CellPosition };
type SelectionState = { selection: CellSelection; activeCell: CellPosition };
type CellEdit = CellPosition & { draft: string; mode: "enter" | "edit" };
type CellBounds = { firstRow: number; lastRow: number; firstColumn: number; lastColumn: number };
type ClipboardRange =
  | { kind: "copy"; bounds: CellBounds }
  | { kind: "cut"; bounds: CellBounds; cutId: string };

type WorksheetOptions = {
  editable: boolean;
  autoFocus?: boolean;
  sheet: Sheet;
  onSave?: (pending?: CellPosition & { cell: Cell }) => void;
  onCellChange: (rowIndex: number, columnIndex: number, cell: Cell) => void;
  onWriteCells: (rowIndex: number, columnIndex: number, block: Cell[][], cutSource?: CellPosition) => void;
};

function createSelectionState(
  selection: CellSelection,
  activeCell = selection.kind === "cell" ? selection.cell : selection.anchor,
): SelectionState {
  return { selection, activeCell };
}

export function useWorksheet({
  sheet, editable, onCellChange, onWriteCells, onSave, autoFocus = false,
}: WorksheetOptions) {
  const columns = sheet.cells[0] ?? [];

  const [{ selection, activeCell }, setSelectionState] = useState(() =>
    createSelectionState({ kind: "cell", cell: { rowIndex: 0, columnIndex: 0 } }),
  );
  const [edit, setEdit] = useState<CellEdit | null>(null);
  const [clipboardRange, setClipboardRange] = useState<ClipboardRange | null>(null);
  const [pasteMessage, setPasteMessage] = useState("");
  const restoreFocus = useRef(autoFocus);
  const activeButton = useRef<HTMLButtonElement | null>(null);
  const saveEnabled = editable && Boolean(onSave);

  function save() {
    if (!editable || !onSave) return;
    if (edit) {
      restoreFocus.current = true;
      setEdit(null);
      const { rowIndex, columnIndex, draft } = edit;
      onSave({ rowIndex, columnIndex, cell: editCell(sheet.cells[rowIndex][columnIndex], draft) });
    } else {
      onSave();
    }
  }

  const selectionStart = selection.kind === "cell" ? selection.cell : selection.anchor;
  const selectionEnd = selection.kind === "cell" ? selection.cell : selection.extent;
  const firstRow = Math.min(selectionStart.rowIndex, selectionEnd.rowIndex);
  const lastRow = Math.max(selectionStart.rowIndex, selectionEnd.rowIndex);
  const firstColumn = Math.min(selectionStart.columnIndex, selectionEnd.columnIndex);
  const lastColumn = Math.max(selectionStart.columnIndex, selectionEnd.columnIndex);
  const selectionBounds = { firstRow, lastRow, firstColumn, lastColumn };

  const focusSelectedCell = useCallback((button: HTMLButtonElement | null) => {
    activeButton.current = button;
    if (button && restoreFocus.current) {
      restoreFocus.current = false;
      button.focus();
    }
  }, []);

  function focusWorksheet() {
    activeButton.current?.focus();
  }

  const updateDraft = useCallback((draft: string) => {
    setEdit((current) => current && { ...current, draft });
  }, []);

  function finishEditOnBlur() {
    if (!restoreFocus.current) finishEdit(true, false);
  }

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

  function startEdit(rowIndex: number, columnIndex: number, replacement?: string) {
    if (!editable) return;
    if (edit) {
      if (edit.mode === "enter" && replacement === undefined) {
        setEdit({ ...edit, mode: "edit" });
      }
      return;
    }
    selectCell(rowIndex, columnIndex);
    const cell = sheet.cells[rowIndex][columnIndex];
    setEdit({
      rowIndex,
      columnIndex,
      mode: replacement === undefined ? "edit" : "enter",
      draft: replacement ?? cell.formula ?? displayCellValue(cell),
    });
  }

  function finishEdit(commit: boolean, returnFocus: boolean) {
    if (!edit) return;

    restoreFocus.current = returnFocus;
    if (commit) {
      const { rowIndex, columnIndex, draft } = edit;
      onCellChange(rowIndex, columnIndex, editCell(sheet.cells[rowIndex][columnIndex], draft));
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

  function selectRow(
    start = selectionStart.rowIndex,
    end = selectionEnd.rowIndex,
    focus = activeCell,
  ) {
    if (!columns.length) return;
    selectArea(
      { rowIndex: start, columnIndex: 0 },
      { rowIndex: end, columnIndex: columns.length - 1 },
      focus,
    );
  }

  function selectColumn(
    start = selectionStart.columnIndex,
    end = selectionEnd.columnIndex,
    focus = activeCell,
  ) {
    if (!columns.length) return;
    selectArea(
      { rowIndex: 0, columnIndex: start },
      { rowIndex: sheet.cells.length - 1, columnIndex: end },
      focus,
    );
  }

  function selectAll() {
    if (!columns.length) return;
    selectArea(
      { rowIndex: 0, columnIndex: 0 },
      { rowIndex: sheet.cells.length - 1, columnIndex: columns.length - 1 },
      activeCell,
    );
  }

  function clearContents() {
    if (!editable || edit) return;
    const cleared = getSelectedCells().map((row) =>
      row.map(({ alignment }) => ({ value: null, formula: null, alignment })),
    );
    onWriteCells(firstRow, firstColumn, cleared);
  }

  function clearClipboard() {
    setClipboardRange(null);
  }

  // Mark the original selection only after the clipboard write succeeds.
  function prepareClipboardWrite(kind: CellClipboard["kind"]) {
    if (!editable || edit) return null;
    const block = getSelectedCells();
    if (!block[0]?.length) return null;

    const payload: CellClipboard = kind === "cut"
      ? { kind, block, cutId: crypto.randomUUID() }
      : { kind, block };

    return {
      payload,
      markWritten() {
        setPasteMessage("");
        setClipboardRange(payload.kind === "cut"
          ? { kind: "cut", bounds: selectionBounds, cutId: payload.cutId }
          : { kind: "copy", bounds: selectionBounds });
      },
    };
  }

  function pasteBlock(payload: CellClipboard) {
    if (!editable || edit) return;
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
      clearClipboard();
    } else {
      onWriteCells(rowIndex, columnIndex, block);
      if (clipboardRange?.kind === "copy") {
        const { firstRow, lastRow, firstColumn, lastColumn } = clipboardRange.bounds;
        if (
          rowIndex <= lastRow && pasteEnd.rowIndex >= firstRow &&
          columnIndex <= lastColumn && pasteEnd.columnIndex >= firstColumn
        ) {
          clearClipboard();
        }
      }
    }

    selectArea(activeCell, pasteEnd);
  }

  return {
    state: {
      sheet, editable, selection, activeCell, selectionBounds, edit,
      clipboardRange, pasteMessage, saveEnabled,
    },
    actions: {
      selectCell, selectArea, selectRow, selectColumn, selectAll, moveSelection, extendSelection,
      startEdit, updateDraft, finishEdit, clearContents, save,
      prepareClipboardWrite, clearClipboard, pasteBlock,
      focusWorksheet, reportClipboardMessage: setPasteMessage,
    },
    focusSelectedCell,
    finishEditOnBlur,
  };
}

export type WorksheetController = ReturnType<typeof useWorksheet>;
export type WorksheetActions = WorksheetController["actions"];
export type WorksheetState = WorksheetController["state"];
