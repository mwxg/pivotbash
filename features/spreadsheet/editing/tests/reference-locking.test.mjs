import assert from "node:assert/strict";
import test from "node:test";
import { cycleReferenceLocks } from "../reference-locking.ts";

test("F4 cycles all four states and returns to the original address", () => {
  let address = "AA100";
  for (const expected of ["$AA$100", "AA$100", "$AA100", "AA100"]) {
    address = cycleReferenceLocks(address);
    assert.equal(address, expected);
  }
});

test("range endpoints cycle independently without changing order or spacing", () => {
  assert.equal(cycleReferenceLocks("A1:B5"), "$A$1:$B$5");
  assert.equal(cycleReferenceLocks("$B$5 : A1"), "B$5 : $A$1");
  assert.equal(cycleReferenceLocks("A$1:$B5"), "$A1:B5");
});

test("invalid references and partial ranges are left alone", () => {
  for (const text of ["", "SUM", "A0", "A1:", ":B2", "A1:B2:C3", "A1+B2", "$$A1", "A1:B0"]) {
    assert.equal(cycleReferenceLocks(text), null);
  }
});
