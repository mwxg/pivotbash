import type { TextSelection } from "./types";

// One tracker per worksheet. Moving the caret does not need a React render.
export function createEditorSelection() {
  let active: HTMLInputElement | null = null;
  let selection: TextSelection | null = null;
  let pending: { draft: string; selection: TextSelection } | null = null;

  function capture(input: HTMLInputElement) {
    const { selectionStart, selectionEnd } = input;
    if (selectionStart === null || selectionEnd === null) return;
    if (active !== input) pending = null;
    active = input;
    selection = { start: selectionStart, end: selectionEnd };
  }

  function request(draft: string, next?: TextSelection) {
    pending = active && next ? { draft, selection: next } : null;
  }

  // React must commit the controlled value before the browser can select its new text.
  function sync(draft: string | undefined) {
    const restore = pending;
    pending = null;
    if (draft === undefined) {
      active = null;
      selection = null;
      return;
    }
    const input = active;
    if (!restore || !input?.isConnected || restore.draft !== draft || input.value !== draft) return;
    input.focus({ preventScroll: true });
    input.setSelectionRange(restore.selection.start, restore.selection.end);
    capture(input);
  }

  return { capture, request, sync, read: () => selection };
}
