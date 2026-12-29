import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  formatPreviousSet,
  formatRestLabel,
  formatWorkoutDuration,
} from "./logger-format";

describe("formatWorkoutDuration", () => {
  it("uses seconds, then mm:ss, then h:mm:ss", () => {
    assert.equal(formatWorkoutDuration(9_000), "9s");
    assert.equal(formatWorkoutDuration(65_000), "1:05");
    assert.equal(formatWorkoutDuration(3_723_000), "1:02:03");
  });
});

describe("formatPreviousSet", () => {
  it("matches the previous-column pattern", () => {
    assert.equal(formatPreviousSet(80, 7, "kg"), "80kg x 7");
    assert.equal(formatPreviousSet(57.5, 12, "kg"), "57.5kg x 12");
    assert.equal(formatPreviousSet(null, null, "kg"), "-");
  });
});

describe("formatRestLabel", () => {
  it("shows OFF or a clock time", () => {
    assert.equal(formatRestLabel(null), "Rest: OFF");
    assert.equal(formatRestLabel(0), "Rest: OFF");
    assert.equal(formatRestLabel(90), "Rest: 1:30");
    assert.equal(formatRestLabel(120), "Rest: 2:00");
  });
});
