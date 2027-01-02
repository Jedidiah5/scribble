import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { CATALOG_FOODS, CATALOG_PORTIONS } from "@/lib/local/catalog-data";
import { rankLocalFoods } from "@/lib/local/search-rank";
import { everydayFoodNames, singular } from "./everyday-foods";
import { amountFor, findVoiceFoods, type VoiceLookups } from "./match-voice";
import { parseVoiceTranscript } from "./parse-voice";
import type { FoodSummary } from "./types";

/** The real food list the app ships with. */
const foods = CATALOG_FOODS as unknown as FoodSummary[];
const lookups: VoiceLookups = {
  search: async (query, limit) => rankLocalFoods(foods, query).slice(0, limit),
  portions: async (foodId) =>
    CATALOG_PORTIONS.filter((p) => p.foodId === foodId).map((p) => ({
      id: p.id,
      unit_name: p.unit_name,
      grams: p.grams,
      calibrated: p.calibrated,
    })),
};

async function log(said: string) {
  return Promise.all(
    parseVoiceTranscript(said).map(async (segment) => {
      const { food } = await findVoiceFoods(segment.foodQuery, lookups);
      assert.ok(food, `no food for "${segment.foodQuery}" in "${said}"`);
      const amount = await amountFor(food, segment, lookups);
      return { name: food.name, ...amount };
    }),
  );
}

const CASES: [said: string, expected: [name: RegExp, grams: number][]][] = [
  ["two eggs", [[/^Eggs, chicken, whole, boiled$/, 100]]],
  ["a banana", [[/^Bananas, flesh only$/, 100]]],
  ["two slices of bread", [[/^Bread, white, average$/, 72]]],
  ["a cup of jollof rice and 150 grams of chicken breast", [[/^Jollof rice$/, 160], [/^Chicken/, 150]]],
  ["200 grams of jollof and a wrap of egusi", [[/^Jollof rice$/, 200], [/^Egusi soup$/, 250]]],
  ["one stick of suya", [[/^Suya$/, 60]]],
  ["two sticks of suya and a wrap of eba", [[/^Suya$/, 120], [/^Eba$/, 250]]],
  ["two cobs of roasted corn", [[/^Roasted corn$/, 240]]],
  ["a sachet of milo", [[/^Milo/, 20]]],
  ["a wrap of moi moi", [[/^Moi moi$/, 150]]],
  ["2 eggs and 2 slices of toast", [[/^Eggs/, 100], [/toasted$/, 62]]],
  ["I had three boiled eggs for breakfast", [[/boiled$/, 150]]],
  ["half an avocado", [[/^Avocado/, 70]]],
  ["one and a half cups of rice", [[/^Rice, white.*boiled/, 240]]],
  ["a hundred and fifty grams of salmon", [[/^Salmon, wild, grilled$/, 150]]],
  ["a large apple", [[/^Apples, eating, raw/, 163]]],
  ["a bowl of porridge with a tablespoon of honey", [[/^Porridge/, 250], [/^Honey$/, 20]]],
  ["mac and cheese", [[/^Macaroni cheese/, 300]]],
  ["fish and chips", [[/^Cod, in batter/, 180], [/^Potato chips/, 150]]],
  ["beans on toast", [[/^Baked beans, canned in tomato sauce$/, 200], [/toasted$/, 62]]],
  ["scrambled eggs on toast", [[/scrambled/, 120], [/toasted$/, 62]]],
  ["a coffee with milk", [[/^Coffee, liquid$/, 250], [/^Milk, semi/, 30]]],
  ["250 ml of milk", [[/^Milk/, 250]]],
  ["a can of coke and a pack of crisps", [[/^Cola$/, 330], [/crisps/, 30]]],
  ["a handful of almonds", [[/^Almonds/, 30]]],
  ["two chicken wings", [[/^Chicken wings/, 70]]],
  ["some pasta", [[/^Pasta.*boiled/, 180]]],
  ["1.5 kg of potatoes", [[/^Potatoes/, 1500]]],
  ["a chicken sandwich", [[/^Sandwich.*chicken/, 180]]],
  ["2 weetabix, a banana and a glass of orange juice", [[/Weetabix/, 40], [/^Bananas/, 100], [/^Orange juice/, 200]]],
  ["steak and sweet potato", [[/steak/, 170], [/^Sweet potato, baked$/, 150]]],
  ["a slice of pizza", [[/^Pizza/, 70]]],
  ["three bananas and some peas", [[/^Bananas/, 300], [/^Peas/, 80]]],
  ["a Big Mac and large fries", [[/Big Mac/, 215], [/^Potato chips/, 188]]],
  ["four chicken nuggets", [[/^Chicken pieces, coated/, 68]]],
  ["rice and beans", [[/^Rice, white.*boiled/, 200], [/boiled/, 200]]],
  ["beef stew", [[/^Stew, beef/, 300]]],
  ["twenty five grams of oats with 200 mls of milk", [[/^Oats/, 25], [/^Milk/, 200]]],
  ["um so I ate like a kebab", [[/^Doner kebab/, 330]]],
  ["rice and stew", [[/^Rice, white.*boiled/, 200], [/^Nigerian stew$/, 100]]],
  ["a wrap of amala and ewedu", [[/^Amala$/, 250], [/^Ewedu$/, 110]]],
  ["a pack of indomie and two boiled eggs", [[/^Indomie \(cooked\)$/, 200], [/^Eggs/, 100]]],
  ["a bowl of pap and three akara", [[/^Pap$/, 500], [/^Akara$/, 120]]],
  ["fried plantain and fish stew", [[/^Dodo$/, 120], [/^Fish stew$/, 200]]],
  // Phones write speech with no commas.
  ["two eggs a slice of toast and a banana", [[/^Eggs/, 100], [/toasted$/, 31], [/^Bananas/, 100]]],
  ["a cup of jollof rice 150 grams of chicken a can of coke", [[/^Jollof rice$/, 160], [/^Chicken/, 150], [/^Cola$/, 330]]],
  ["chicken breast 200 grams and some pasta", [[/^Chicken/, 200], [/^Pasta/, 180]]],
  ["i had about 3 sausages two large eggs half an avocado", [[/^Sausages/, 120], [/^Eggs/, 125], [/^Avocado/, 70]]],
  ["two plates of fried rice", [[/^Fried rice$/, 700]]],
];

describe("voice logging against the real food list", () => {
  for (const [said, expected] of CASES) {
    it(said, async () => {
      const got = await log(said);
      assert.equal(got.length, expected.length, JSON.stringify(got));
      expected.forEach(([name, grams], i) => {
        assert.match(got[i]!.name, name);
        assert.equal(got[i]!.grams, grams);
      });
    });
  }

  it("says when a weight is only a typical size", async () => {
    assert.equal((await log("two eggs"))[0]!.estimated, true);
    assert.equal((await log("120 grams of eggs"))[0]!.estimated, false);
    assert.equal((await log("a cup of jollof rice"))[0]!.estimated, false);
  });

  it("prefers a food the user made themselves", async () => {
    const mine = { ...foods[0]!, id: "mine", name: "Pancakes", aliases: [], source: "user" };
    const { food } = await findVoiceFoods("pancakes", {
      ...lookups,
      search: async (query, limit) => [mine, ...(await lookups.search(query, limit))],
    });
    assert.equal(food?.id, "mine");
  });

  it("only points at foods that exist", () => {
    const names = new Set(foods.map((food) => food.name));
    assert.deepEqual(everydayFoodNames().filter((name) => !names.has(name)), []);
  });

  it("makes plurals singular", () => {
    assert.deepEqual(
      ["eggs", "strawberries", "tomatoes", "peaches", "hummus", "couscous", "peas"].map(singular),
      ["egg", "strawberry", "tomato", "peach", "hummus", "couscous", "pea"],
    );
  });
});
