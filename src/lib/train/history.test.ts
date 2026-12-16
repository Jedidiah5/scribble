import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { estimateOneRm } from "@/lib/nutrition/onerm";

describe("exercise progress maths", () => {
  it("uses Epley for session e1RM ranking", () => {
    const heavy = estimateOneRm(100, 5);
    const light = estimateOneRm(90, 8);
    assert.ok(heavy > 100);
    assert.ok(heavy > light);
  });
});
