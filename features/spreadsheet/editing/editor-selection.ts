import type { TextSelection } from "./types";

// One tracker per worksheet. Consumers can subscribe to caret and editor changes.
export function createEditorSelection() {
  let snapshot: { input: HTMLInputElement; selection: TextSelection; value: string } | null = null;
  const listeners = new Set<() => void>();
  let pending: { draft: string; selection: TextSelection } | null = null;

  function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  }

  function capture(input: HTMLInputElement) {
    const { selectionStart: start, selectionEnd: end, value } = input;
    if (start === null || end === null) return;
    if (snapshot?.input !== input) pending = null;
    else if (snapshot.value === value && snapshot.selection.start === start && snapshot.selection.end === end) return;
    snapshot = { input, selection: { start, end }, value };
    listeners.forEach(listener => listener());
  }

  function request(draft: string, next?: TextSelection) {
    pending = snapshot && next ? { draft, selection: next } : null;
  }

  // React must commit the controlled value before the browser can select its new text.
  function sync(draft: string | undefined) {
    const restore = pending;
    pending = null;
    if (draft === undefined) {
      if (snapshot) {
        snapshot = null;
        listeners.forEach(listener => listener());
      }
      return;
    }
    const input = snapshot?.input;
    if (!restore || !input?.isConnected || restore.draft !== draft || input.value !== draft) return;
    input.focus({ preventScroll: true });
    input.setSelectionRange(restore.selection.start, restore.selection.end);
    capture(input);
  }

  return { capture, request, sync, subscribe, getSnapshot: () => snapshot, read: () => snapshot?.selection ?? null };
}
