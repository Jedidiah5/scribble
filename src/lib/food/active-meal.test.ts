import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { activeMealForHour } from "./active-meal";

describe("activeMealForHour", () => {
  it("maps morning, midday, evening, and late night", () => {
    assert.equal(activeMealForHour(8), "breakfast");
    assert.equal(activeMealForHour(12), "lunch");
    assert.equal(activeMealForHour(18), "dinner");
    assert.equal(activeMealForHour(22), "snack");
  });
});
