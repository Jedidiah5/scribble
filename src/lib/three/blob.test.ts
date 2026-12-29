import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { welcomeGreetAmount } from "./blob";

describe("welcomeGreetAmount", () => {
  it("starts at full greeting and fades out", () => {
    assert.equal(welcomeGreetAmount(0, false), 1);
    assert.ok(welcomeGreetAmount(0.9, false) > 0.4);
    assert.ok(welcomeGreetAmount(0.9, false) < 0.6);
  });

  it("stops after the greeting window", () => {
    assert.equal(welcomeGreetAmount(1.8, false), 0);
    assert.equal(welcomeGreetAmount(4, false), 0);
  });

  it("stays still when reduced motion is on", () => {
    assert.equal(welcomeGreetAmount(0, true), 0);
    assert.equal(welcomeGreetAmount(0.4, true), 0);
  });
});
