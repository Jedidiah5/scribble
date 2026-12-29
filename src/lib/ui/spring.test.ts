import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { createSpring, springAtRest, stepSpring } from "./spring";

const config = { stiffness: 380, damping: 28 };

describe("spring", () => {
  it("settles on its target", () => {
    const s = createSpring(0);
    s.target = 100;
    for (let i = 0; i < 180; i++) stepSpring(s, config, 1 / 60);
    assert.ok(springAtRest(s));
    assert.ok(Math.abs(s.value - 100) < 0.01);
  });

  it("overshoots a little, but not by more than 10%", () => {
    const s = createSpring(0);
    s.target = 100;
    let peak = 0;
    for (let i = 0; i < 180; i++) {
      stepSpring(s, config, 1 / 60);
      peak = Math.max(peak, s.value);
    }
    assert.ok(peak > 100 && peak < 110, `peak ${peak}`);
  });

  it("stays stable after a long pause", () => {
    const s = createSpring(0);
    s.target = 100;
    stepSpring(s, config, 30);
    assert.ok(s.value >= 0 && s.value <= 110);
  });
});
