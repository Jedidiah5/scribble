import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { rankLocalFoods } from "./search-rank";

describe("rankLocalFoods", () => {
  const foods = [
    { name: "Yam, tuber, boiled", aliases: ["iyan", "pounded yam"] },
    { name: "Rice, white, boiled", aliases: ["white rice"] },
    { name: "Baked beans, canned in tomato sauce", aliases: [] },
  ];

  it("ranks alias exact matches first", () => {
    const ranked = rankLocalFoods(foods, "iyan");
    assert.equal(ranked[0]?.aliases.includes("iyan"), true);
  });

  it("matches UK names", () => {
    const ranked = rankLocalFoods(foods, "baked beans");
    assert.equal(ranked[0]?.name.startsWith("Baked beans"), true);
  });
});
