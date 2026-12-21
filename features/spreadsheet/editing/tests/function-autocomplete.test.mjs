import assert from "node:assert/strict";
import test from "node:test";
import { functionQuery, insertFunction } from "../function-autocomplete.ts";

const query = (draft, caret = draft.length) => functionQuery(draft, { start: caret, end: caret });
const names = draft => query(draft)?.matches.map(item => item.name);

test("match registered names case-insensitively at valid operand positions", () => {
  assert.deepEqual(names("=co"), ["COUNT", "COUNTA"]);
  assert.deepEqual(names("=COUNT"), ["COUNT", "COUNTA"]);
  assert.deepEqual(names("=A1+  m"), ["MAX", "MIN"]);
  assert.deepEqual(names("=SUM(A1:A5,av"), ["AVERAGE"]);
  assert.deepEqual(names("=(Su"), ["SUM"]);
});

test("ignore text, addresses, range endpoints, invalid prefixes and noncollapsed selections", () => {
  for (const draft of ["", "=", "M", "=A1", "=$A", "=A$1", "=1E10", "=1M", "=SUM(", "=A1: M", "=XYZ", "=A1 M"]) {
    assert.equal(query(draft), null, draft);
  }
  assert.equal(query("=A1", 2), null);
  assert.equal(query("=M:A2", 2), null);
  assert.equal(functionQuery("=MA", { start: 1, end: 3 }), null);
});

test("accept a nested suggestion without adding a closing parenthesis or losing the suffix", () => {
  const draft = "=SUM(A1,m)";
  assert.deepEqual(insertFunction(draft, query(draft, 9), 1), {
    draft: "=SUM(A1,MIN()", selection: { start: 12, end: 12 },
  });
  assert.deepEqual(insertFunction("=su", query("=su"), 0), {
    draft: "=SUM(", selection: { start: 5, end: 5 },
  });
});

test("replace the entire identifier and reuse its opening parenthesis and spacing", () => {
  const draft = "=avErage (A1:A5)+B1";
  assert.deepEqual(insertFunction(draft, query(draft, 3), 0), {
    draft: "=AVERAGE (A1:A5)+B1", selection: { start: 10, end: 10 },
  });
});
