import { Check, X } from "lucide-react";
import { useEffect, type KeyboardEventHandler, type RefObject } from "react";
import { NameBox } from "./NameBox";
import { useWorksheetContext } from "./WorksheetContext";

type FormulaBarProps = {
  inputRef: RefObject<HTMLInputElement | null>;
  cellEditorRef: RefObject<HTMLInputElement | null>;
  onKeyDown: KeyboardEventHandler<HTMLInputElement>;
  onCompositionStart: () => void;
  onCompositionEnd: () => void;
};

const buttonClass = "flex size-7 shrink-0 items-center justify-center enabled:hover:bg-nav-highlight disabled:text-marquee focus-visible:outline-accent";

export function FormulaBar({ inputRef, cellEditorRef, onKeyDown, onCompositionStart, onCompositionEnd }: FormulaBarProps) {
  const { state, actions, editorSelection, finishEditOnBlur } = useWorksheetContext();
  const { activeCell, activeContents, edit, sheet } = state;
  const { rowIndex, columnIndex } = activeCell;
  const cell = sheet.cells[rowIndex]?.[columnIndex];

  useEffect(() => {
    function focusBar(event: KeyboardEvent) {
      if (event.key !== "F2" || !event.ctrlKey || event.altKey || event.metaKey ||
          event.shiftKey || event.isComposing) return;
      const input = inputRef.current;
      if (!input || input.disabled) return;
      event.preventDefault();
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
      editorSelection.capture(input);
    }
    window.addEventListener("keydown", focusBar);
    return () => window.removeEventListener("keydown", focusBar);
  }, [inputRef, editorSelection]);

  return (
    <div
      className="mb-2 flex shrink-0 items-center gap-1 border-x border-b border-divider bg-panel p-1"
      onBlur={event => {
        const next = event.relatedTarget;
        if (next instanceof Node && (event.currentTarget.contains(next) || next === cellEditorRef.current)) return;
        finishEditOnBlur();
      }}
    >
      <NameBox />
      <button
        type="button"
        aria-label="Cancel edit"
        title="Cancel edit (Esc)"
        className={`${buttonClass} text-danger`}
        disabled={!edit}
        onMouseDown={event => event.preventDefault()}
        onClick={() => actions.finishEdit(false, true)}
      >
        <X size={18} aria-hidden />
      </button>
      <button
        type="button"
        aria-label="Commit edit"
        title="Commit edit"
        className={`${buttonClass} text-accent`}
        disabled={!edit}
        onMouseDown={event => event.preventDefault()}
        onClick={() => actions.finishEdit(true, true)}
      >
        <Check size={18} aria-hidden />
      </button>
      <span aria-hidden className="px-1 font-serif text-lg italic text-muted">fx</span>
      <input
        ref={inputRef}
        aria-label="Formula bar"
        aria-keyshortcuts="Control+F2"
        className="min-w-0 flex-1 border border-panel-border bg-worksheet px-2 py-1 font-mono text-sm text-cell-text focus:border-accent focus:outline-none"
        disabled={!cell}
        value={edit?.draft ?? activeContents}
        onFocus={event => {
          if (edit?.mode !== "point") actions.startEdit(rowIndex, columnIndex);
          editorSelection.capture(event.currentTarget);
        }}
        onSelect={event => editorSelection.capture(event.currentTarget)}
        onChange={event => {
          editorSelection.capture(event.currentTarget);
          actions.updateDraft(event.currentTarget.value);
        }}
        onKeyDown={onKeyDown}
        onCompositionStart={onCompositionStart}
        onCompositionEnd={onCompositionEnd}
      />
    </div>
  );
}
