import { parseTokens } from "./parser.ts";
import type { CellReference } from "./references";
import { tokenizeFormula } from "./tokenizer.ts";
import { FormulaSyntaxError } from "./types.ts";

// Preserve the original spelling between replaced tokens.
export function rewriteReferences(
  source: string,
  rewrite: (reference: CellReference) => string | undefined,
  options: {
    normalizeIdentifiers?: boolean;
    range?: (start: CellReference, end: CellReference) => [string, string] | "#REF!" | undefined;
  },
): string {
  if (!source.startsWith("=")) return source;

  let tokens;
  try {
    tokens = tokenizeFormula(source);
    // Copy and cut require valid expressions. Normalization also accepts incomplete input.
    if (options.range) parseTokens(tokens, source.length);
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
      const separator = tokens[i + 1];
      const last = tokens[i + 2];
      if (options.range && separator?.type === "symbol" && separator.symbol === ":" &&
          last?.type === "reference") {
        const range = options.range(token.reference, last.reference);
        i += 2;
        if (range === undefined) continue;
        replacement = range === "#REF!" ? range : range[0] + source.slice(token.end, last.start) + range[1];
        end = last.end;
      } else {
        replacement = rewrite(token.reference);
      }
    } else if (token.type === "identifier" && options.normalizeIdentifiers) replacement = token.name;
    if (replacement === undefined) continue;
    result += source.slice(cursor, token.start) + replacement;
    cursor = end;
  }
  return result + source.slice(cursor);
}
