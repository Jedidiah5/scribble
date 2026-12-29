import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  parseNumericDraft,
  sanitizeDecimalInput,
  sanitizeIntegerInput,
} from "./set-numeric";

describe("sanitizeDecimalInput", () => {
  it("keeps multi-digit and decimal drafts", () => {
    assert.equal(sanitizeDecimalInput("80"), "80");
    assert.equal(sanitizeDecimalInput("57.5"), "57.5");
    assert.equal(sanitizeDecimalInput("57."), "57.");
    assert.equal(sanitizeDecimalInput("57.5.1"), "57.51");
    assert.equal(sanitizeDecimalInput("8a0"), "80");
  });
});

describe("sanitizeIntegerInput", () => {
  it("keeps digits only", () => {
    assert.equal(sanitizeIntegerInput("12"), "12");
    assert.equal(sanitizeIntegerInput("1a2"), "12");
  });
});

describe("parseNumericDraft", () => {
  it("leaves incomplete drafts unset", () => {
    assert.equal(parseNumericDraft(""), null);
    assert.equal(parseNumericDraft("."), null);
  });

  it("parses finished numbers", () => {
    assert.equal(parseNumericDraft("80"), 80);
    assert.equal(parseNumericDraft("57.5"), 57.5);
    assert.equal(parseNumericDraft("57."), 57);
  });
});
