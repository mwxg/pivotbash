import { formatReference, parseReference } from "../formulas/references.ts";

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
