import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  parseVoiceSegment,
  parseVoiceTranscript, splitFoods,
  splitVoiceItems,
} from "./parse-voice";

describe("splitVoiceItems", () => {
  it("splits on and / commas", () => {
    assert.deepEqual(splitVoiceItems("jollof and egusi, dodo"), [
      "jollof",
      "egusi",
      "dodo",
    ]);
  });
});

describe("parseVoiceSegment", () => {
  it("parses grams before food", () => {
    const s = parseVoiceSegment("200g jollof rice");
    assert.deepEqual(s.quantity, { kind: "grams", grams: 200 });
    assert.equal(s.foodQuery, "jollof rice");
  });

  it("parses trailing grams", () => {
    const s = parseVoiceSegment("baked beans 150g");
    assert.deepEqual(s.quantity, { kind: "grams", grams: 150 });
    assert.equal(s.foodQuery, "baked beans");
  });

  it("parses portion words", () => {
    const s = parseVoiceSegment("two wraps of egusi");
    assert.deepEqual(s.quantity, {
      kind: "portion",
      count: 2,
      unit: "wrap",
    });
    assert.equal(s.foodQuery, "egusi");
  });

  it("parses a cooking spoon", () => {
    const s = parseVoiceSegment("a cooking spoon of stew");
    assert.deepEqual(s.quantity, {
      kind: "portion",
      count: 1,
      unit: "cooking spoon",
    });
    assert.equal(s.foodQuery, "stew");
  });
});

describe("parseVoiceTranscript", () => {
  it("handles a full meal phrase", () => {
    const items = parseVoiceTranscript(
      "200 grams of jollof and a wrap of egusi and one piece of chicken",
    );
    assert.equal(items.length, 3);
    assert.equal(items[0]!.foodQuery, "jollof");
    assert.deepEqual(items[0]!.quantity, { kind: "grams", grams: 200 });
    assert.equal(items[1]!.foodQuery, "egusi");
    assert.deepEqual(items[1]!.quantity, {
      kind: "portion",
      count: 1,
      unit: "wrap",
    });
    assert.equal(items[2]!.foodQuery, "chicken");
    assert.deepEqual(items[2]!.quantity, {
      kind: "portion",
      count: 1,
      unit: "piece",
    });
  });
});

describe("splitFoods", () => {
  const foods = new Set(["eba", "egusi soup", "fried rice", "plantain", "chicken"]);
  const isFood = async (words: string) => foods.has(words);
  const one = (foodQuery: string) => ({ raw: foodQuery, foodQuery, quantity: { kind: "portion" as const, count: 1, unit: "wrap" } });

  it("cuts foods said without a pause, and the amount stays with the first", async () => {
    const parts = await splitFoods(one("eba egusi soup"), isFood);
    assert.deepEqual(parts?.map((part) => part.foodQuery), ["eba", "egusi soup"]);
    assert.deepEqual(parts?.map((part) => part.quantity.kind), ["portion", "unknown"]);
    const three = await splitFoods(one("fried rice plantain chicken"), isFood);
    assert.deepEqual(three?.map((part) => part.foodQuery), ["fried rice", "plantain", "chicken"]);
  });

  it("leaves words it does not know alone", async () => {
    assert.equal(await splitFoods(one("mystery egusi soup"), isFood), null);
  });
});
