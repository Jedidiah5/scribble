import assert from "node:assert/strict";
import { test } from "node:test";

import { Walker, type Spot } from "./walker";

const run = (walker: Walker, seconds: number, spot: Spot) => {
  for (let i = 0; i < seconds * 60; i++) walker.step(1 / 60, spot);
};

test("walks along the edge to where the letters are", () => {
  const walker = new Walker();
  run(walker, 0.5, { x: 100, y: 50 });
  assert.equal(walker.walking, true);
  run(walker, 4, { x: 100, y: 50 });
  assert.ok(Math.abs(walker.x - 100) < 3);
  assert.equal(walker.walking, false);
});

test("hops to the next question and lands on it", () => {
  const walker = new Walker();
  run(walker, 4, { x: 100, y: 50 });
  walker.leap();
  run(walker, 0.3, { x: 300, y: 250 });
  assert.equal(walker.hopping, true);
  run(walker, 1, { x: 300, y: 250 });
  assert.equal(walker.hopping, false);
  assert.ok(Math.abs(walker.x - 300) < 3);
  assert.equal(walker.y, 250);
});

test("gets his phone out when nothing happens, and puts it away again", () => {
  const walker = new Walker();
  run(walker, 8, { x: 100, y: 50 });
  assert.ok(walker.phone > 0.95);
  walker.busy();
  run(walker, 1, { x: 100, y: 50 });
  assert.ok(walker.phone < 0.05);
});

test("with less motion he is simply there", () => {
  const walker = new Walker(true);
  walker.step(1 / 60, { x: 100, y: 50 });
  walker.leap();
  walker.step(1 / 60, { x: 300, y: 250 });
  assert.deepEqual([walker.x, walker.y, walker.walking], [300, 250, false]);
});
