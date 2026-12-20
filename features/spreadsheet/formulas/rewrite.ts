import { parseTokens } from "./parser.ts";
import type { CellReference } from "./references";
import { tokenizeFormula } from "./tokenizer.ts";
import { FormulaSyntaxError } from "./types.ts";

// preserve the original spelling of everything between reference tokens
export function rewriteReferences(
  source: string,
  rewrite: (reference: CellReference) => string,
  options?: { requireValidFormula: boolean },
): string {
  if (!source.startsWith("=")) return source;

  let tokens;
  try {
    tokens = tokenizeFormula(source);
    if (options?.requireValidFormula) parseTokens(tokens, source.length);
  } catch (error) {
    // keep unsupported input intact so the user can correct it
    if (error instanceof FormulaSyntaxError) return source;
    throw error;
  }

  let result = "";
  let cursor = 0;
  for (const token of tokens) {
    if (token.type !== "reference") continue;
    result += source.slice(cursor, token.start) + rewrite(token.reference);
    cursor = token.end;
  }
  return result + source.slice(cursor);
}
