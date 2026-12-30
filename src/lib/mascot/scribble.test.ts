import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { mascotMood } from "./mood";
import { Scribble } from "./scribble";
import { buildShapes, POINTS, TAP_SHAPES } from "./shapes";

const run = (pal: Scribble, seconds: number) => {
  for (let i = 0; i < seconds * 60; i++) pal.step(1 / 60, () => 0.5);
};

describe("mascot shapes", () => {
  it("gives every shape the same number of real points, inside the canvas", () => {
    for (const [name, points] of Object.entries(buildShapes())) {
      assert.equal(points.length, POINTS, name);
      for (const p of points) {
        assert.ok(Number.isFinite(p.x + p.y + p.z), name);
        assert.ok(Math.abs(p.x) < 1.5 && Math.abs(p.y) < 1.5, name);
      }
    }
  });
});

describe("mascot mood", () => {
  it("follows the day on Today only", () => {
    assert.equal(mascotMood("today", 0), "sleepy");
    assert.equal(mascotMood("today", 0.4), "steady");
    assert.equal(mascotMood("today", 1), "proud");
    assert.equal(mascotMood("welcome", 0), "steady");
  });
});

describe("mascot taps", () => {
  it("goes through the shapes and back to a ball", () => {
    const pal = new Scribble();
    for (const shape of TAP_SHAPES) {
      pal.tap();
      assert.equal(pal.shape, shape);
      run(pal, 1);
    }
    run(pal, 3);
    assert.equal(pal.shape, "ball");
  });

  it("gets dizzy when tapped fast, then recovers", () => {
    const pal = new Scribble();
    for (let i = 0; i < 6; i++) {
      pal.tap();
      run(pal, 0.1);
    }
    assert.equal(pal.eyes, "dizzy");
    run(pal, 3);
    assert.equal(pal.eyes, "open");
  });
});
