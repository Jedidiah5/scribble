import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { figureSex, muscleMapModelUrl } from "./figure-sex";

describe("figureSex", () => {
  it("uses the female body only when profile sex is female", () => {
    assert.equal(figureSex("female"), "female");
    assert.equal(figureSex("male"), "male");
  });

  it("defaults to male when sex is unset", () => {
    assert.equal(figureSex(null), "male");
    assert.equal(figureSex(undefined), "male");
    assert.equal(figureSex(""), "male");
  });

  it("points each sex at its compressed muscle-map GLB", () => {
    assert.equal(muscleMapModelUrl("female"), "/models/muscle-map.glb");
    assert.equal(muscleMapModelUrl("male"), "/models/muscle-map-male.glb");
  });
});
