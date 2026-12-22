import { subtractRange } from "../rendering/selection.ts";
import { parseReference } from "../formulas/references.ts";
import { cellBounds, type CellBounds } from "../ranges.ts";
import type { CellEdit, TextSelection } from "./types";

type ReferenceSpan = TextSelection & { bounds: CellBounds };

export type ReferenceOutline = {
  bounds: CellBounds;
  color: string;
  active: boolean;
};

export function referenceOutlines(draft: string, point?: TextSelection): ReferenceOutline[] {
  const outlines = new Map<string, ReferenceOutline>();
  for (const { start, end, bounds } of referenceSpans(draft)) {
    const { firstRow, lastRow, firstColumn, lastColumn } = bounds;
    const key = [firstRow, lastRow, firstColumn, lastColumn].join(",");
    // After a typed colon the pointed span covers only one endpoint.
    const active = !!point && start <= point.start && point.end <= end;
    const existing = outlines.get(key);
    if (existing) {
      existing.active ||= active;
    } else {
      const color = `var(--formula-reference-${outlines.size % 8 + 1})`;
      outlines.set(key, { bounds, color, active });
    }
  }
  return [...outlines.values()];
}

export function worksheetReferences(edit: CellEdit | null, rowCount: number, columnCount: number) {
  if (!edit) return [];
  const point = edit.mode === "point" ? edit.point.referenceSpan : undefined;
  const outlines = referenceOutlines(edit.draft, point);
  // Assign colors in formula order before giving the pointed range tint priority.
  outlines.sort((a, b) => Number(b.active) - Number(a.active));
  const covered: CellBounds[] = [];
  return outlines.flatMap(({ bounds, active, color }) => {
    if (bounds.firstRow >= rowCount || bounds.firstColumn >= columnCount) return [];
    const visible = {
      ...bounds,
      lastRow: Math.min(bounds.lastRow, rowCount - 1),
      lastColumn: Math.min(bounds.lastColumn, columnCount - 1),
    };
    let fills = [visible];
    for (const higher of covered) {
      fills = fills.flatMap(part => subtractRange(part, higher));
      if (!fills.length) break;
    }
    covered.push(visible);
    return [{
      bounds: visible, active, color, fills,
      showBottom: visible.lastRow === bounds.lastRow,
      showRight: visible.lastColumn === bounds.lastColumn,
    }];
  });
}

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
