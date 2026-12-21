import { useMemo, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { autocompleteKey, editorQuery, insertFunction } from "./editing/function-autocomplete";
import type { TextSelection } from "./editing/types";
import type { WorksheetController } from "./useWorksheet";

export function useFunctionAutocomplete({ state: { edit }, editorSelection, actions }: WorksheetController) {
  const snapshot = useSyncExternalStore(editorSelection.subscribe, editorSelection.getSnapshot, () => null);
  const [composing, setComposing] = useState(false);
  const [choice, setChoice] = useState<{ selection: TextSelection; index: number } | null>(null);
  const [dismissed, setDismissed] = useState<{ edit: typeof edit; start: number } | null>(null);
  const query = useMemo(() => {
    if (!snapshot || snapshot.value !== edit?.draft) return null;
    return editorQuery(edit, snapshot.selection, composing);
  }, [snapshot, edit, composing]);

  // A new query starts at the first match. Dismissal lasts for this caret snapshot only.
  const index = choice && choice.selection === snapshot?.selection ? choice.index : 0;
  const open = query && snapshot && index >= 0 &&
    !(dismissed?.edit === edit && dismissed.start === query.start);
  function select(index: number) {
    if (snapshot) setChoice({ selection: snapshot.selection, index });
  }

  function accept(index: number) {
    if (!query || !edit) return;
    const next = insertFunction(edit.draft, query, index);
    select(-1);
    actions.updateDraft(next.draft, next.selection);
  }

  function handleKey(event: KeyboardEvent<HTMLElement>) {
    if (!open || event.target !== snapshot.input || snapshot.input.getAttribute("aria-expanded") !== "true") return false;
    const action = autocompleteKey(event, query.matches.length, index);
    if (!action) return false;
    if (action.type === "caret") {
      // Dismiss just this identifier, leaving other functions in the draft available.
      setDismissed({ edit, start: query.start });
      return true;
    }
    if (action.type === "edit") {
      select(-1);
      return false;
    }
    event.preventDefault();
    if (action.type === "accept") accept(index);
    else select(action.type === "dismiss" ? -1 : action.index);
    return true;
  }

  return {
    handleKey,
    composition: {
      onCompositionStart: () => setComposing(true),
      onCompositionEnd: () => setComposing(false),
    },
    menu: open ? { anchor: snapshot.input, matches: query.matches, index, select, accept } : null,
  };
}
