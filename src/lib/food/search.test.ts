import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { addFoods, NO_FOODS, searchOnPhone, type KnownFood } from "./search";

const food = (id: string, name: string, over: Partial<KnownFood> = {}): KnownFood => ({
  id,
  name,
  brand: null,
  aliases: [],
  region: "UK",
  source: "user",
  confidence: "label",
  kcal_per_100g: 100,
  protein_per_100g: 5,
  carbs_per_100g: 10,
  fat_per_100g: 2,
  fibre_per_100g: 1,
  is_recipe: false,
  ...over,
});

describe("searchOnPhone", () => {
  it("finds shipped foods with no server", async () => {
    const hits = await searchOnPhone("jollof", NO_FOODS);
    assert.match(hits[0]!.name, /jollof/i);
  });

  it("puts favourites, recents and their own foods first", async () => {
    const mine = {
      favourites: [food("f", "Mum's egg stew")],
      recent: [food("r", "Egg sandwich"), food("f", "Mum's egg stew")],
      own: [food("o", "Egg muffin")],
    };
    const ids = (await searchOnPhone("egg", mine)).slice(0, 4).map((hit) => hit.id);
    assert.deepEqual(ids.slice(0, 3), ["f", "r", "o"]);
    assert.ok(ids[3] && !["f", "r", "o"].includes(ids[3]));
  });

  it("shows a shipped food once when they have logged it before", async () => {
    const [first] = (await searchOnPhone("jollof", NO_FOODS)) as [KnownFood];
    const logged = { ...first, id: "server-id" };
    const hits = await searchOnPhone("jollof", { ...NO_FOODS, recent: [logged] });
    assert.equal(hits[0]!.id, "server-id");
    assert.equal(hits.filter((hit) => hit.source_ref === first.source_ref).length, 1);
  });

  it("lists favourites then recents before they type", async () => {
    const mine = { ...NO_FOODS, favourites: [food("f", "A")], recent: [food("r", "B")] };
    assert.deepEqual((await searchOnPhone("", mine)).map((hit) => hit.id), ["f", "r"]);
  });
});

describe("addFoods", () => {
  it("only ever adds to the end", () => {
    const shown = [food("1", "A"), food("2", "B", { source: "cofid", source_ref: "9" })];
    const more = [food("3", "C"), food("x", "B", { source: "cofid", source_ref: "9" }), food("1", "A")];
    assert.deepEqual(addFoods(shown, more, 10).map((hit) => hit.id), ["1", "2", "3"]);
    assert.equal(addFoods(shown, more, 2).length, 2);
  });
});
