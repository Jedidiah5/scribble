import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { callerKey, overLimit } from "./rate-limit";

describe("overLimit", () => {
  it("lets the limit through, then stops, then starts again", () => {
    const at = 1_000_000;
    assert.deepEqual([1, 2, 3].map(() => overLimit("a", 2, 1000, at)), [false, false, true]);
    assert.equal(overLimit("b", 2, 1000, at), false);
    assert.equal(overLimit("a", 2, 1000, at + 1000), false);
  });
});

describe("callerKey", () => {
  it("does not trust an id that the browser made up", () => {
    const request = new Request("https://x.test", { headers: { "x-forwarded-for": "1.2.3.4, 9.9.9.9" } });
    assert.equal(callerKey(request, { id: "made-up", mode: "local" }), "1.2.3.4");
    assert.equal(callerKey(request, { id: "real", mode: "remote" }), "real");
  });
});
