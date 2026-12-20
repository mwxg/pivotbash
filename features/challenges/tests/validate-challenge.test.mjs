import assert from "node:assert/strict";
import test from "node:test";
import { createCell, createSheet, cellFromInput } from "../../spreadsheet/workbook.ts";
import { assertChallengeValidation, validateChallengeAnswer } from "../validate-challenge.ts";

function book() {
  return { editable: true, sheets: [createSheet(3, 4), createSheet(1, 1)] };
}

test("omitting validation or ranges checks the entire workbook", () => {
  const actual = book();
  actual.sheets[1].cells[0][0] = createCell(42);
  for (const validation of [undefined, {}]) {
    assert.equal(validateChallengeAnswer(actual, book(), validation), false);
    assert.equal(validateChallengeAnswer(book(), book(), validation), true);
  }
  assert.equal(validateChallengeAnswer(actual, book(), { ranges: ["A1"] }), true);
});

test("every included cell matters while gaps and other sheets are ignored", () => {
  const validation = { ranges: ["b2:a1", "D3"] };
  const actual = book();
  actual.sheets[0].cells[1][2] = createCell("scratch");
  actual.sheets[1].cells[0][0] = createCell(99);
  assert.equal(validateChallengeAnswer(actual, book(), validation), true);
  for (const [row, column] of [[0, 0], [0, 1], [1, 0], [1, 1], [2, 3]]) {
    const changed = structuredClone(actual);
    changed.sheets[0].cells[row][column] = createCell(1);
    assert.equal(validateChallengeAnswer(changed, book(), validation), false);
  }
});

test("range comparison preserves type, blank and pending formula semantics", () => {
  const actual = book();
  const answer = book();
  const validation = { ranges: ["A1"] };
  actual.sheets[0].cells[0][0] = cellFromInput("=1+1");
  assert.equal(validateChallengeAnswer(actual, answer, validation), false);
  actual.sheets[0].cells[0][0] = createCell("2");
  answer.sheets[0].cells[0][0] = createCell(2);
  assert.equal(validateChallengeAnswer(actual, answer, validation), false);
});

test("invalid configuration fails at load and cannot pass submission", () => {
  const challenge = { slug: "sample", startingWorkbook: book(), answerWorkbook: book() };
  const check = validation => assertChallengeValidation({ ...challenge, validation });
  assert.doesNotThrow(() => check({ ranges: ["A1:D3"] }));
  for (const ranges of [[], "A1", [null], [""], ["A:A"], ["$A1"], ["A1", "E1"], ["D3:D4"]]) {
    assert.throws(() => check({ ranges }), /sample/);
    assert.equal(validateChallengeAnswer(book(), book(), { ranges }), false);
  }
});

test("both workbooks must contain every row and column in the range", () => {
  const short = book();
  short.sheets[0].cells[1].pop();
  const validation = { ranges: ["C1:D3"] };
  for (const [startingWorkbook, answerWorkbook] of [[short, book()], [book(), short]]) {
    assert.throws(() => assertChallengeValidation({ startingWorkbook, answerWorkbook, validation }));
    assert.equal(validateChallengeAnswer(startingWorkbook, answerWorkbook, validation), false);
  }
});
