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
