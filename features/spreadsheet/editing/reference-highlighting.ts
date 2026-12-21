import { parseReference } from "../formulas/references.ts";
import { cellBounds, type CellBounds } from "../ranges.ts";
import type { TextSelection } from "./types";

type ReferenceSpan = TextSelection & { bounds: CellBounds };

// Scan whole words so a malformed token can't hide references elsewhere in the draft.
export function referenceSpans(draft: string): ReferenceSpan[] {
  const spans: ReferenceSpan[] = [];
  if (!draft.startsWith("=")) return spans;

  let rangeStart = null;
  for (const match of draft.matchAll(/"[^"]*(?:"|$)|[\w.$]+/g)) {
    const start = match.index;
    const end = start + match[0].length;
    const address = parseReference(match[0]);
    // LOG10 is a function name when followed by an opening parenthesis.
    if (!address || /^\s*\(/.test(draft.slice(end)) || draft[start - 1] === "#") continue;

    const last = spans.at(-1);
    if (last && rangeStart && /^\s*:\s*$/.test(draft.slice(last.end, start))) {
      last.bounds = cellBounds(rangeStart, address);
      last.end = end;
      rangeStart = null;
    } else {
      spans.push({ start, end, bounds: cellBounds(address, address) });
      rangeStart = address;
    }
  }
  return spans;
}
