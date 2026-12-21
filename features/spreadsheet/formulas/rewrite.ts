import { parseTokens } from "./parser.ts";
import type { CellReference } from "./references";
import { tokenizeFormula } from "./tokenizer.ts";
import { FormulaSyntaxError } from "./types.ts";

// Preserve the original spelling between replaced tokens.
export function rewriteReferences(
  source: string,
  rewrite: (reference: CellReference) => string | undefined,
  options?: { requireValidFormula?: boolean; normalizeIdentifiers?: boolean; translateRanges?: boolean },
): string {
  if (!source.startsWith("=")) return source;

  let tokens;
  try {
    tokens = tokenizeFormula(source);
    if (options?.requireValidFormula) {
      // Cut redirection still needs separate rules for partially moved ranges.
      if (!options.translateRanges &&
          tokens.some(t => t.type === "identifier" || (t.type === "symbol" && t.symbol === ":"))) {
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
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    let replacement;
    let end = token.end;
    if (token.type === "reference") {
      replacement = rewrite(token.reference);
      const separator = tokens[i + 1];
      const last = tokens[i + 2];
      if (options?.translateRanges && separator?.type === "symbol" && separator.symbol === ":" &&
          last?.type === "reference") {
        const right = rewrite(last.reference);
        // A broken endpoint invalidates the rectangle, keeping the formula parseable.
        replacement = replacement === "#REF!" || right === "#REF!" ? "#REF!" :
          (replacement ?? source.slice(token.start, token.end)) +
          source.slice(token.end, last.start) + (right ?? source.slice(last.start, last.end));
        end = last.end;
        i += 2;
      }
    }
    else if (token.type === "identifier" && options?.normalizeIdentifiers) replacement = token.name;
    if (replacement === undefined) continue;
    result += source.slice(cursor, token.start) + replacement;
    cursor = end;
  }
  return result + source.slice(cursor);
}
