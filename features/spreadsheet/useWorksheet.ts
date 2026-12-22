import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { autoSum } from "./auto-sum";
import { entryBlock, entryFromInput } from "./entry";
import { createEditorSelection } from "./editing/editor-selection";
import { lockPointReference, pointFromEditor, resumeEditing } from "./editing/point";
import { lockDraftReference } from "./editing/reference-locking";
import type { CellEdit, TextSelection } from "./editing/types";
import { createClipboardPayload, preparePasteBlock, type CellClipboard } from "./clipboard";
import type { FillDirection } from "./fill";
import { selectionExtent } from "./navigation";
import { cellBounds, type CellBounds } from "./ranges";
import { canPasteCells, displayCellValue, editCell, type Cell, type CellPosition, type Sheet } from "./workbook";

type CellSelection =
  | { kind: "cell"; cell: CellPosition }
  | { kind: "range"; anchor: CellPosition; extent: CellPosition };
type SelectionState = { selection: CellSelection; activeCell: CellPosition };
type ClipboardRange =
  | { kind: "copy"; bounds: CellBounds }
  | { kind: "cut"; bounds: CellBounds; cutId: string };

type WorksheetOptions = {
  editable: boolean;
  autoFocus?: boolean;
  sheet: Sheet;
  onSave?: (pending: CellEdit | null) => string | undefined;
  onFill: (bounds: CellBounds, direction: FillDirection) => void;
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
  sheet, editable, onCellChange, onWriteCells, onFill, onSave, autoFocus = false,
}: WorksheetOptions) {
  const columns = sheet.cells[0] ?? [];

  const [{ selection, activeCell }, setSelectionState] = useState(() =>
    createSelectionState({ kind: "cell", cell: { rowIndex: 0, columnIndex: 0 } }),
  );
  const [edit, setEdit] = useState<CellEdit | null>(null);
  const [editorSelection] = useState(createEditorSelection);
  const initialCaret = useRef<number | null>(null);
  useLayoutEffect(() => {
    // The new in-cell editor has captured focus by the time layout effects run.
    if (edit && initialCaret.current !== null) {
      const caret = initialCaret.current;
      editorSelection.request(edit.draft, { start: caret, end: caret });
    }
    initialCaret.current = null;
    editorSelection.sync(edit?.draft);
  }, [edit, editorSelection]);
  const [clipboardRange, setClipboardRange] = useState<ClipboardRange | null>(null);
  const [statusMessage, setStatusMessage] = useState("");
  const restoreFocus = useRef(autoFocus);
  const activeButton = useRef<HTMLButtonElement | null>(null);
  const saveEnabled = editable && Boolean(onSave);
  const active = sheet.cells[activeCell.rowIndex]?.[activeCell.columnIndex];
  const activeContents = active ? active.formula ?? displayCellValue(active) : "";
  // Merely inspecting a cell must not reparse numeric-looking text or booleans.
  const textEdit = edit?.mode === "point" ? resumeEditing(edit) : edit;
  const pendingEdit = textEdit?.mode === "edit" && textEdit.draft === activeContents ? null : textEdit;

  function save() {
    if (!editable || !onSave) return;
    if (edit) {
      restoreFocus.current = true;
      setEdit(null);
    }
    const message = onSave(pendingEdit);
    setStatusMessage(message ?? "");
  }

  const selectionStart = selection.kind === "cell" ? selection.cell : selection.anchor;
  const selectionEnd = selection.kind === "cell" ? selection.cell : selection.extent;
  const selectionBounds = cellBounds(selectionStart, selectionEnd);
  const { firstRow, lastRow, firstColumn, lastColumn } = selectionBounds;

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

  const updateDraft = useCallback((draft: string, selection?: TextSelection) => {
    editorSelection.request(draft, selection);
    setEdit((current) => current && resumeEditing(current, draft));
  }, [editorSelection]);

  function lockReference() {
    if (!editable || !edit) return;
    if (edit.mode === "point") {
      const next = lockPointReference(edit);
      if (!next) return;
      const caret = next.point.referenceSpan.end;
      editorSelection.request(next.draft, { start: caret, end: caret });
      setEdit(next);
      return;
    }
    const selection = editorSelection.read();
    if (!selection) return;
    const next = lockDraftReference(edit.draft, selection);
    if (next) updateDraft(next.draft, next.selection);
  }

  function pointAt(anchor: CellPosition, extent: CellPosition = anchor, fresh = false) {
    if (!editable || !edit || !sheet.cells[anchor.rowIndex]?.[anchor.columnIndex] ||
        !sheet.cells[extent.rowIndex]?.[extent.columnIndex]) return false;
    const next = pointFromEditor(edit, editorSelection, anchor, extent, fresh);
    if (!next) return false;
    setEdit(next);
    return true;
  }

  function finishEditOnBlur() {
    if (!restoreFocus.current) finishEdit(true, false);
  }

  function selectCell(rowIndex: number, columnIndex: number) {
    setStatusMessage("");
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
      if (edit.mode !== "edit" && replacement === undefined) {
        setEdit(resumeEditing(edit, edit.draft, "edit"));
      }
      return;
    }
    // Keep the anchor and extent available for Ctrl+Enter and Escape.
    if (rowIndex !== activeCell.rowIndex || columnIndex !== activeCell.columnIndex ||
        rowIndex < firstRow || rowIndex > lastRow || columnIndex < firstColumn || columnIndex > lastColumn) {
      selectCell(rowIndex, columnIndex);
    } else {
      setStatusMessage("");
    }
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
    if (commit && pendingEdit) {
      const { rowIndex, columnIndex, draft } = edit;
      onCellChange(rowIndex, columnIndex, editCell(sheet.cells[rowIndex][columnIndex], draft));
    }
    setEdit(null);
  }

  function commitEntry() {
    if (!editable || !edit || !active) return;
    // An unchanged F2 or formula bar edit retains the original value type.
    const entry = pendingEdit ? entryFromInput(pendingEdit.draft) : active;
    const block = entryBlock(sheet, selectionBounds, edit, entry);
    if (!block) return;
    restoreFocus.current = true;
    onWriteCells(firstRow, firstColumn, block);
    setEdit(null);
  }

  function moveTo({ rowIndex, columnIndex }: CellPosition) {
    if (!sheet.cells[rowIndex]?.[columnIndex]) return false;
    if (edit) finishEdit(true, true);
    restoreFocus.current = !!edit || rowIndex !== activeCell.rowIndex || columnIndex !== activeCell.columnIndex;
    selectCell(rowIndex, columnIndex);
    return true;
  }

  function moveSelection(rowIndex: number, columnIndex: number, direction: CellPosition) {
    return moveTo({ rowIndex: rowIndex + direction.rowIndex, columnIndex: columnIndex + direction.columnIndex });
  }

  function extendSelection(target: CellPosition) {
    const extent = selectionExtent(selectionStart, activeCell, target);
    if (!sheet.cells[extent.rowIndex]?.[extent.columnIndex] ||
        (extent.rowIndex === selectionEnd.rowIndex && extent.columnIndex === selectionEnd.columnIndex)) return null;
    if (edit) finishEdit(true, true);
    selectArea(selectionStart, extent, activeCell);
    return extent;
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

  function applyAutoSum() {
    if (!editable || edit || !active) return;
    const result = autoSum(sheet, selectionBounds);
    if (!result) {
      setStatusMessage("Select numeric data with room for totals, or an empty row or column next to the data.");
      focusWorksheet();
      return;
    }
    setStatusMessage("");
    if (result.kind === "edit") {
      initialCaret.current = result.caret;
      setEdit(result.edit);
      return;
    }
    const { rowIndex, columnIndex, block } = result;
    onWriteCells(rowIndex, columnIndex, block);
    if (activeCell.rowIndex === rowIndex && activeCell.columnIndex === columnIndex) focusWorksheet();
    else restoreFocus.current = true;
    selectArea({ rowIndex, columnIndex }, {
      rowIndex: rowIndex + block.length - 1,
      columnIndex: columnIndex + block[0].length - 1,
    });
  }

  function fill(direction: FillDirection) {
    if (!editable || edit) return;
    setStatusMessage("");
    onFill(selectionBounds, direction);
    focusWorksheet();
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

    const payload = createClipboardPayload(kind, block, selectionBounds);

    return {
      payload,
      markWritten() {
        setStatusMessage("");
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
      setStatusMessage("The clipboard cells do not fit at this location.");
      return;
    }

    const pasteEnd = {
      rowIndex: rowIndex + block.length - 1,
      columnIndex: columnIndex + block[0].length - 1,
    };

    setStatusMessage("");
    if (payload.kind === "cut" && clipboardRange?.kind === "cut" && payload.cutId === clipboardRange.cutId) {
      onWriteCells(rowIndex, columnIndex, block, {
        rowIndex: clipboardRange.bounds.firstRow,
        columnIndex: clipboardRange.bounds.firstColumn,
      });
      clearClipboard();
    } else {
      onWriteCells(rowIndex, columnIndex, preparePasteBlock(payload, activeCell, sheet));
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
      sheet, editable, selection, activeCell, activeContents, selectionBounds, edit,
      clipboardRange, statusMessage, saveEnabled,
    },
    actions: {
      selectCell, selectArea, selectRow, selectColumn, selectAll, moveSelection, extendSelection,
      startEdit, updateDraft, lockReference, pointAt, finishEdit, commitEntry, moveTo, clearContents, save,
      autoSum: applyAutoSum,
      fillDown: () => fill("down"),
      fillRight: () => fill("right"),
      prepareClipboardWrite, clearClipboard, pasteBlock,
      focusWorksheet, reportClipboardMessage: setStatusMessage,
    },
    editorSelection,
    focusSelectedCell,
    finishEditOnBlur,
  };
}

export type WorksheetController = ReturnType<typeof useWorksheet>;
export type WorksheetActions = WorksheetController["actions"];
export type WorksheetState = WorksheetController["state"];
