import { functionCatalog } from "../formulas/functions/registry.ts";
import { parseReference } from "../formulas/references.ts";
import { canInsertReference } from "./reference-insertion.ts";
import type { CellEdit, TextSelection } from "./types";

export function functionQuery(draft: string, selection: TextSelection | null) {
  if (!draft.startsWith("=") || !selection || selection.start !== selection.end) return null;
  const caret = selection.start;
  if (caret < 2 || caret > draft.length) return null;
  const prefix = draft.slice(0, caret).match(/[\w.$]+$/)?.[0];
  if (!prefix || !/^[a-z_][\w.]*$/i.test(prefix)) return null;
  const start = caret - prefix.length;
  const before = draft.slice(0, start);
  // Functions can start in operand positions, but never as range endpoints.
  if (before.trimEnd().endsWith(":") || !canInsertReference(before, { start, end: start })) return null;

  const tail = draft.slice(caret).match(/^[\w.$]*/)?.[0] ?? "";
  const end = caret + tail.length;
  const after = draft.slice(end);
  if (tail.includes("$") || /^\s*:/.test(after)) return null;
  if (parseReference(prefix + tail) && !after.trimStart().startsWith("(")) return null;
  const upper = prefix.toUpperCase();
  const matches = functionCatalog.filter(item => item.name.startsWith(upper));
  if (!matches.length) return null;
  return { start, end, prefix, matches };
}

export type FunctionQuery = NonNullable<ReturnType<typeof functionQuery>>;

export function editorQuery(edit: CellEdit | null, selection: TextSelection | null, composing: boolean) {
  if (!edit || edit.mode === "point" || composing) return null;
  return functionQuery(edit.draft, selection);
}

type MenuKey = Pick<KeyboardEvent, "key" | "shiftKey" | "ctrlKey" | "altKey" | "metaKey">;

// Only a visible menu owns these keys. Enter always reaches the editor's commit handler.
export function autocompleteKey(event: MenuKey, count: number, index: number) {
  if (!count || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return null;
  switch (event.key) {
    case "ArrowUp": return { type: "select", index: (index + count - 1) % count } as const;
    case "ArrowDown": return { type: "select", index: (index + 1) % count } as const;
    case "Tab": return { type: "accept" } as const;
    case "Escape": return { type: "dismiss" } as const;
    case "ArrowLeft":
    case "ArrowRight": return { type: "caret" } as const;
    case "F2": return { type: "edit" } as const;
    default: return null;
  }
}

export function insertFunction(draft: string, query: FunctionQuery, index: number) {
  const { name } = query.matches[index];
  const suffix = draft.slice(query.end);
  const opening = suffix.match(/^\s*\(/)?.[0];
  const before = draft.slice(0, query.start) + name;
  const caret = before.length + (opening?.length ?? 1);
  return {
    draft: before + (opening ? "" : "(") + suffix,
    selection: { start: caret, end: caret },
  };
}
