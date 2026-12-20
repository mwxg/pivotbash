import { formatReference } from "./references.ts";
import { rewriteReferences } from "./rewrite.ts";

export function normalizeFormula(source: string): string {
  return rewriteReferences(source, formatReference, { normalizeIdentifiers: true });
}
