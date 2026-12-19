import { formatReference } from "./references.ts";
import { tokenizeFormula } from "./tokenizer.ts";
import { FormulaSyntaxError } from "./types.ts";

// preserve the original spelling of everything between reference tokens
export function normalizeFormula(source: string): string {
  if (!source.startsWith("=")) return source;

  let tokens;
  try {
    tokens = tokenizeFormula(source);
  } catch (error) {
    // keep unsupported input intact so the user can correct it
    if (error instanceof FormulaSyntaxError) return source;
    throw error;
  }

  let result = "";
  let cursor = 0;
  for (const token of tokens) {
    if (token.type !== "reference") continue;
    result += source.slice(cursor, token.start) + formatReference(token.reference);
    cursor = token.end;
  }
  return result + source.slice(cursor);
}
