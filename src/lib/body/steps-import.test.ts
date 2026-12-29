import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  appleHealthImportUrl,
  overwriteDailySteps,
  parseStepsImportQuery,
} from "./steps-import";

describe("parseStepsImportQuery", () => {
  it("accepts a whole step count and ISO date", () => {
    const parsed = parseStepsImportQuery({
      count: "8421",
      date: "2026-12-29",
      source: "apple-health",
    });
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    assert.equal(parsed.value.count, 8421);
    assert.equal(parsed.value.date, "2026-12-29");
    assert.equal(parsed.value.source, "apple-health");
  });

  it("defaults the date to the given local today", () => {
    const parsed = parseStepsImportQuery({ count: "100" }, "2026-12-29");
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    assert.equal(parsed.value.date, "2026-12-29");
    assert.equal(parsed.value.source, "apple-health");
  });

  it("rejects counts outside 0 to 100000 and non-integers", () => {
    assert.equal(parseStepsImportQuery({ count: "-1" }).ok, false);
    assert.equal(parseStepsImportQuery({ count: "100001" }).ok, false);
    assert.equal(parseStepsImportQuery({ count: "12.5" }).ok, false);
    assert.equal(parseStepsImportQuery({ count: "nope" }).ok, false);
  });

  it("rejects a non-ISO date", () => {
    assert.equal(
      parseStepsImportQuery({ count: "10", date: "29-12-2026" }).ok,
      false,
    );
  });
});

describe("overwriteDailySteps", () => {
  it("replaces the stored count instead of adding", () => {
    assert.equal(overwriteDailySteps(5000, 8421), 8421);
    assert.equal(overwriteDailySteps(8421, 8421), 8421);
    assert.equal(overwriteDailySteps(null, 1200), 1200);
  });
});

describe("appleHealthImportUrl", () => {
  it("builds the shortcut template from the current origin", () => {
    assert.equal(
      appleHealthImportUrl("https://scribble.example"),
      "https://scribble.example/steps/import?count=STEPS&date=DATE&source=apple-health",
    );
  });
});
