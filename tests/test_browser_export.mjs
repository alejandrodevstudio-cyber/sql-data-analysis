import test from "node:test";
import assert from "node:assert/strict";
import { safeCsvCell, csvText } from "../demo/js/export.js";

test("CSV formula prefixes are neutralized", () => {
  assert.equal(safeCsvCell("=SUM(A1:A2)"), "\"'=SUM(A1:A2)\"");
  assert.equal(safeCsvCell("+1"), "\"'+1\"");
  assert.equal(safeCsvCell("@name"), "\"'@name\"");
});

test("CSV quoting preserves embedded quotes", () => {
  assert.equal(safeCsvCell('Acme "West"'), "\"Acme \"\"West\"\"\"");
  assert.equal(csvText([["a", "b"], ["c", "d"]]), "\"a\",\"b\"\n\"c\",\"d\"");
});

test("CSV formula prefixes after whitespace and controls are neutralized", () => {
  for (const value of [" =1", "\t=1", "\r+1", "\n-1", "\uFEFF@name", "\u0000=1", "  @name"]) {
    assert.equal(safeCsvCell(value), '"\'' + value + '"');
  }
});
test("CSV leading control characters and ordinary values", () => {
  assert.equal(safeCsvCell("\tplain"), '"\'\tplain"');
  assert.equal(safeCsvCell("\nplain"), '"\'\nplain"');
  assert.equal(safeCsvCell("Acme"), '"Acme"');
  assert.equal(safeCsvCell(null), '""');
  assert.equal(safeCsvCell(42), '"42"');
});
