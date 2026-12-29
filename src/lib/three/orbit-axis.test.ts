import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { classifyDragAxis } from "./runtime";

describe("classifyDragAxis", () => {
  it("waits until the finger has moved far enough", () => {
    assert.equal(classifyDragAxis(4, 3), "undecided");
  });

  it("treats a sideways drag as orbit", () => {
    assert.equal(classifyDragAxis(24, 6), "orbit");
  });

  it("leaves a vertical swipe for page scroll", () => {
    assert.equal(classifyDragAxis(4, 28), "scroll");
  });
});
