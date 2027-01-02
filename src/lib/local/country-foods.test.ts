import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { amountFor, findVoiceFoods, type VoiceLookups } from "@/lib/food/match-voice";
import { parseVoiceTranscript } from "@/lib/food/parse-voice";
import type { FoodSummary } from "@/lib/food/types";
import type { Country } from "@/lib/profile/country";
import { CATALOG_FOODS, CATALOG_PORTIONS } from "./catalog-data";
import { homeRegions, listOf, listsFor, loadCountryList } from "./country-foods";
import { rankLocalFoods } from "./search-rank";

async function living(country: Country) {
  const lists = await Promise.all(listsFor(country).map(loadCountryList));
  const foods = [CATALOG_FOODS, ...lists.map((list) => list.foods)].flat();
  const portions = [CATALOG_PORTIONS, ...lists.map((list) => list.portions)].flat();
  const home = homeRegions(country);
  const search = (query: string) => rankLocalFoods(foods, query, home);
  const lookups: VoiceLookups = {
    search: async (query, limit) => search(query).slice(0, limit) as unknown as FoodSummary[],
    portions: async (id) => portions.filter((portion) => portion.foodId === id),
    home,
  };
  const say = (words: string) =>
    Promise.all(
      parseVoiceTranscript(words).map(async (segment) => {
        const { food } = await findVoiceFoods(segment.foodQuery, lookups);
        return [food?.name, food && (await amountFor(food, segment, lookups)).grams];
      }),
    );
  return { foods, search, say };
}

describe("foods by country", () => {
  it("puts American foods first in the US", async () => {
    const { search } = await living("US");
    const first = (query: string) => search(query)[0]?.name;
    assert.equal(first("banana"), "Banana, raw");
    assert.equal(first("zucchini"), "Summer squash, green, raw");
    assert.equal(first("fries"), "Potato, french fries");
    assert.equal(first("mac and cheese"), "Macaroni or noodles with cheese");
    assert.equal(first("cheeseburger"), "Cheeseburger");
    assert.equal(first("egg"), "Egg, whole, boiled or poached");
  });

  it("still finds Nigerian food there", async () => {
    const { search } = await living("US");
    assert.equal(search("egusi")[0]?.name, "Egusi soup");
    assert.equal(search("jollof")[0]?.name, "Jollof rice");
    assert.equal(search("suya")[0]?.name, "Suya");
  });

  it("gives Canada its own foods and the American ones", async () => {
    const { search } = await living("CA");
    assert.equal(search("poutine")[0]?.name, "Poutine");
    assert.equal(search("butter tart")[0]?.region, "CA");
    assert.equal(search("tourtiere")[0]?.region, "CA");
    assert.equal(search("cheeseburger")[0]?.region, "US");
    assert.equal(search("eba")[0]?.name, "Eba");
  });

  it("changes nothing for everyone else", async () => {
    const { foods, search } = await living("NG");
    assert.equal(foods.length, CATALOG_FOODS.length);
    assert.equal(search("banana")[0]?.name, "Bananas, flesh only");
  });

  it("understands cups and slices by voice", async () => {
    const { say } = await living("US");
    assert.deepEqual(await say("two eggs and a slice of bread"), [
      ["Egg, whole, boiled or poached", 100],
      ["Bread, white", 28],
    ]);
    const [rice] = await say("a cup of rice");
    assert.equal(rice?.[0], "Rice, white, cooked");
  });

  it("gives every food its own id, and the id says which list it is from", async () => {
    const ids = new Set<string>();
    for (const list of ["us", "ca"] as const) {
      const { foods, portions } = await loadCountryList(list);
      for (const row of [...foods, ...portions]) {
        assert.match(row.id, /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-8[0-9a-f]{3}-[0-9]{12}$/);
        assert.ok(!ids.has(row.id), row.id);
        ids.add(row.id);
      }
      for (const food of foods) assert.equal(listOf(food.id), list);
    }
    assert.equal(listOf(CATALOG_FOODS[0]!.id), null);
  });
});

describe("restaurant food", () => {
  it("finds a Shah's platter, typed or said", async () => {
    const { search, say } = await living("UK");
    for (const query of ["shahs", "Shah's", "Shah’s rice platter", "shahs halal"]) {
      assert.match(search(query)[0]?.name ?? "", /^Shah's chicken over rice/, query);
    }
    const [platter] = await say("a shah's rice platter");
    assert.equal(platter?.[1], 425);
  });
});

test("a food from another country can be told apart from a loose match at home", async () => {
  const { isCloseMatch } = await import("./search-rank");
  const { foods } = await loadCountryList("ca");
  assert.ok(foods.some((food) => isCloseMatch(food, "poutine")));
  assert.equal(isCloseMatch({ name: "Courgette, raw", aliases: [] }, "poutine"), false);
});
