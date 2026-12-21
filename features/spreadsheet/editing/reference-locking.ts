import { formatReference, parseReference } from "../formulas/references.ts";
import { tokenizeFormula } from "../formulas/tokenizer.ts";
import { FormulaSyntaxError } from "../formulas/types.ts";
import type { TextSelection } from "./types";

function cycleAddress(address: string) {
  const ref = parseReference(address);
  if (!ref) return null;
  // Relative → both locked → row locked → column locked → relative.
  return formatReference({
    ...ref,
    absoluteColumn: !ref.absoluteColumn,
    absoluteRow: ref.absoluteColumn === ref.absoluteRow,
  });
}

export function cycleReferenceLocks(text: string): string | null {
  const parts = text.split(/(\s*:\s*)/);
  if (parts.length === 1) return cycleAddress(text);
  if (parts.length !== 3) return null;
  const first = cycleAddress(parts[0]);
  const last = cycleAddress(parts[2]);
  return first && last ? first + parts[1] + last : null;
}

function referenceTarget(draft: string, selection: TextSelection) {
  const { start, end } = selection;
  if (start < 1 || end < start || end > draft.length) return null;
  // Token offsets work even with open parentheses and unfinished argument lists.
  const references = tokenizeFormula(draft).filter(token => token.type === "reference" &&
    !/[\w.$]/.test(draft[token.start - 1]) && !/[\w.$]/.test(draft[token.end] ?? ""));
  if (start === end) {
    return references.find(token => token.start <= start && start <= token.end);
  }
  // The lock cycle validates the contents. Never lock a substring of an address.
  if (references.some(token => token.start === start) && references.some(token => token.end === end)) {
    return selection;
  }
  return null;
}

function mapCaret(before: string, after: string, offset: number) {
  if (offset === before.length) return after.length;
  // Keep the same number of column letters and row digits before the caret.
  const prefix = before.slice(0, offset);
  let remaining = prefix.replaceAll("$", "").length;
  let index = 0;
  while (remaining > 0) {
    if (after[index++] !== "$") remaining--;
  }
  if (prefix.endsWith("$") && after[index] === "$") index++;
  return index;
}

export function lockDraftReference(draft: string, selection: TextSelection) {
  if (!draft.startsWith("=")) return null;
  let target;
  try {
    target = referenceTarget(draft, selection);
  } catch (error) {
    if (error instanceof FormulaSyntaxError) return null;
    throw error;
  }
  if (!target) return null;
  const { start, end } = target;
  const before = draft.slice(start, end);
  const after = cycleReferenceLocks(before);
  if (!after) return null;
  const span = { start, end: start + after.length };
  const caret = start + mapCaret(before, after, selection.start - start);
  return {
    draft: draft.slice(0, start) + after + draft.slice(end),
    selection: selection.start === selection.end ? { start: caret, end: caret } : span,
  };
}
