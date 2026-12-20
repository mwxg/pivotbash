import { parseTokens } from "./parser.ts";
import type { CellReference } from "./references";
import { tokenizeFormula } from "./tokenizer.ts";
import { FormulaSyntaxError } from "./types.ts";

// Preserve the original spelling between replaced tokens.
export function rewriteReferences(
  source: string,
  rewrite: (reference: CellReference) => string | undefined,
  options?: { requireValidFormula?: boolean; normalizeIdentifiers?: boolean },
): string {
  if (!source.startsWith("=")) return source;

  let tokens;
  try {
    tokens = tokenizeFormula(source);
    if (options?.requireValidFormula) {
      // Keep copy and move formulas intact until range-aware rewriting is available.
      if (tokens.some(t => t.type === "identifier" || (t.type === "symbol" && t.symbol === ":"))) {
        return source;
      }
      parseTokens(tokens, source.length);
    }
  } catch (error) {
    // keep unsupported input intact so the user can correct it
    if (error instanceof FormulaSyntaxError) return source;
    throw error;
  }

  let result = "";
  let cursor = 0;
  for (const token of tokens) {
    let replacement;
    if (token.type === "reference") replacement = rewrite(token.reference);
    else if (token.type === "identifier" && options?.normalizeIdentifiers) replacement = token.name;
    if (replacement === undefined) continue;
    result += source.slice(cursor, token.start) + replacement;
    cursor = token.end;
  }
  return result + source.slice(cursor);
}
