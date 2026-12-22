import { matchErrorCode } from "./errors.ts";
import { parseReference } from "./references.ts";
import { FormulaSyntaxError, type FormulaToken } from "./types.ts";

// offsets include the leading =
// the end offset is exclusive
export function tokenizeFormula(source: string): FormulaToken[] {
  if (!source.startsWith("=")) throw new FormulaSyntaxError("Expected '='", 0);

  const tokens: FormulaToken[] = [];
  const number = /(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/y;
  const address = /[$a-zA-Z][$a-zA-Z0-9]*/y;
  const text = /"((?:[^"]|"")*)"/y;
  // A name like LOG10 is a reference unless it introduces a call.
  const functionName = /[a-zA-Z_][a-zA-Z0-9_.]*(?=\s*\()/y;
  let start = 1;
  while (start < source.length) {
    const symbol = source[start];
    if (/\s/.test(symbol)) {
      start++;
      continue;
    }
    if (symbol === "#") {
      const code = matchErrorCode(source, start);
      if (!code) throw new FormulaSyntaxError("Unknown error literal", start);
      tokens.push({ type: "error", code, start, end: start + code.length });
      start += code.length;
      continue;
    }
    if (symbol === '"') {
      text.lastIndex = start;
      const match = text.exec(source);
      if (!match) throw new FormulaSyntaxError("Unterminated text", start);
      tokens.push({ type: "literal", value: match[1].replaceAll('""', '"'), start, end: text.lastIndex });
      start = text.lastIndex;
      continue;
    }
    if (symbol === "<" || symbol === ">") {
      const pair = source.slice(start, start + 2);
      if (pair === "<>" || pair === "<=" || pair === ">=") {
        tokens.push({ type: "symbol", symbol: pair, start, end: start + 2 });
        start += 2;
        continue;
      }
    }
    if (symbol === "=" || symbol === "<" || symbol === ">" ||
        symbol === "+" || symbol === "-" || symbol === "*" || symbol === "/" ||
        symbol === "^" || symbol === "%" || symbol === "(" || symbol === ")" ||
        symbol === ":" || symbol === ",") {
      tokens.push({ type: "symbol", symbol, start, end: start + 1 });
      start++;
      continue;
    }

    number.lastIndex = start;
    const literal = number.exec(source);
    if (literal) {
      const value = Number(literal[0]);
      if (!Number.isFinite(value)) throw new FormulaSyntaxError("Number out of range", start);
      tokens.push({ type: "number", value, start, end: number.lastIndex });
      start = number.lastIndex;
      continue;
    }

    functionName.lastIndex = start;
    const identifier = functionName.exec(source);
    if (identifier) {
      tokens.push({ type: "identifier", name: identifier[0].toUpperCase(), start, end: functionName.lastIndex });
      start = functionName.lastIndex;
      continue;
    }

    address.lastIndex = start;
    const name = address.exec(source);
    if (!name) throw new FormulaSyntaxError("Unexpected character", start);
    if (/^(true|false)$/i.test(name[0])) {
      tokens.push({ type: "literal", value: name[0].toUpperCase() === "TRUE", start, end: address.lastIndex });
      start = address.lastIndex;
      continue;
    }
    const reference = parseReference(name[0]);
    if (!reference) throw new FormulaSyntaxError("Expected a cell reference", start);
    tokens.push({ type: "reference", reference, start, end: address.lastIndex });
    start = address.lastIndex;
  }
  return tokens;
}
