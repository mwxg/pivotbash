import assert from "node:assert/strict";
import test from "node:test";
import { cellFromInput, initializeWorkbook, pasteCells, updateCell } from "../../spreadsheet/workbook.ts";
import { submitChallenge } from "../challenge-submission.ts";
import { copyAndPaste } from "../data/copy-and-paste.ts";

test("Copy and Paste requires both fruit columns and ignores edits outside A1:B5", () => {
  const { startingWorkbook, answerWorkbook, validation } = copyAndPaste;
  const solved = workbook => submitChallenge(workbook, answerWorkbook, 0, null, validation).finishTime !== null;
  const block = startingWorkbook.sheets[0].cells.slice(0, 5).map(row => [row[0]]);
  const copied = pasteCells(startingWorkbook, 0, 0, 1, block);
  const cut = pasteCells(startingWorkbook, 0, 0, 1, block, { rowIndex: 0, columnIndex: 0 });

  assert.equal(solved(copied), true);
  assert.equal(solved(updateCell(copied, 0, 0, 3, "scratch")), true);
  assert.equal(solved(updateCell(copied, 0, 5, 1, "scratch")), true);
  assert.equal(solved(cut), false);
  assert.equal(solved(updateCell(copied, 0, 0, 0, "changed")), false);
  assert.equal(solved(updateCell(copied, 0, 4, 1, "wrong")), false);
});

function book(input = "") {
  const row = ["10", "20", input, "=C1*2"].map(cellFromInput);
  return initializeWorkbook({ editable: true, sheets: [{ cells: [row] }] });
}

function pending(draft) {
  return { rowIndex: 0, columnIndex: 2, draft };
}

test("range submission checks recalculated dependents and ignores unrelated changes", () => {
  const start = book();
  start.sheets[0].cells[0][0] = cellFromInput("scratch");
  const answer = book("30");
  const validation = { ranges: ["B1", "D1"] };
  const solved = submitChallenge(start, answer, 0, pending("=B1+10"), validation);
  assert.notEqual(solved.finishTime, null);
  assert.equal(solved.workbook.sheets[0].cells[0][3].value, 60);
  assert.equal(submitChallenge(start, answer, 0, pending("=B1+11"), validation).finishTime, null);
  assert.equal(submitChallenge(start, answer, 0, pending("=B1+10")).finishTime, null);
  assert.equal(submitChallenge(answer, answer, 0, null, { ranges: [] }).finishTime, null);
});

test("submission records time before reading the draft or validating the result", (t) => {
  let now = 1250;
  t.mock.method(performance, "now", () => now);
  const answer = book("30");
  const edit = {
    ...pending(""),
    get draft() {
      now += 500;
      return "=a1+b1";
    },
  };
  const result = submitChallenge(book(), answer, 1000, edit);
  assert.equal(result.finishTime, 250);
  assert.equal(result.workbook.editable, false);
  const [, , c, d] = result.workbook.sheets[0].cells[0];
  assert.equal(c.formula, "=A1+B1");
  assert.equal(c.value, 30);
  assert.equal(d.value, 60);
});

test("equivalent formulas and literal values pass with or without an active edit", () => {
  const answer = book("=A1+B1");
  for (const input of ["30", "=10+20", "=60/2"]) {
    assert.notEqual(submitChallenge(book(), answer, 0, pending(input)).finishTime, null);
    assert.notEqual(submitChallenge(book(input), answer, 0, null).finishTime, null);
  }
});

test("incorrect pending edits override a previously correct value and remain editable", () => {
  const answer = book("30");
  for (const draft of ["=A1*B1", "=1/0", "=C1", "=1+", ""]) {
    const result = submitChallenge(book("30"), answer, 0, pending(draft));
    assert.equal(result.finishTime, null);
    assert.equal(result.workbook.editable, true);
    assert.equal(result.workbook.sheets[0].cells[0][2].formula, draft || null);
  }
  assert.equal(submitChallenge(book(), book("0"), 0, pending("=C1")).finishTime, null);
});

test("a retry uses the original start time and leaves restart and answer data untouched", (t) => {
  let now = 2000;
  t.mock.method(performance, "now", () => now);
  const start = book();
  const answer = book("30");
  const original = structuredClone({ start, answer });
  const failed = submitChallenge(start, answer, 1000, pending("=1/0"));
  now = 3500;
  const solved = submitChallenge(failed.workbook, answer, 1000, pending("=A1+B1"));
  assert.equal(solved.finishTime, 2500);
  assert.deepEqual({ start, answer }, original);
  assert.equal(failed.workbook.sheets[0].cells[0][2].formula, "=1/0");
});
