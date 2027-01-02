import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { CATALOG_FOODS, CATALOG_PORTIONS } from "@/lib/local/catalog-data";
import { catalogFood, syncCatalogFood } from "./catalog-sync";
import { mergeWithCatalog, shippedHits } from "./server-catalog";
import type { FoodSummary } from "./types";

type Row = Record<string, unknown>;

/** Just enough of the Supabase client to run the sync against plain arrays. */
function fakeDb() {
  const tables: Record<string, Row[]> = { foods: [], recipe_ingredients: [], food_portions: [] };
  let writes = 0;
  const query = (table: string, act: (rows: Row[]) => Row[]) => {
    const tests: ((row: Row) => boolean)[] = [];
    const run = () => act(tables[table]!.filter((row) => tests.every((test) => test(row))));
    const same = (key: string, value: unknown) => {
      tests.push((row) => (row[key] ?? null) === value);
      return chain;
    };
    const chain = {
      select: () => chain, order: () => chain, limit: () => chain, eq: same, is: same,
      maybeSingle: async () => ({ data: run()[0] ?? null, error: null }),
      then: (done: (value: unknown) => void) => done({ data: run(), error: null }),
    };
    return chain;
  };
  const from = (table: string) => ({
    select: () => query(table, (rows) => rows),
    update: (values: Row) =>
      query(table, (rows) => {
        writes += rows.length;
        return rows.map((row) => Object.assign(row, values));
      }),
    insert: async (rows: Row | Row[]) => {
      writes += 1;
      tables[table]!.push(...[rows].flat());
      return { error: null };
    },
  });
  return { tables, writes: () => writes, client: { from } as never };
}

const dish = (ref: string) => CATALOG_FOODS.find((food) => food.source_ref === ref)!;

describe("putting shipped foods on the server", () => {
  it("adds a dish with its ingredients and portions, once", async () => {
    const db = fakeDb();
    const fishStew = dish("recipe:fish-stew");
    const id = await syncCatalogFood(db.client, fishStew);
    assert.equal(id, fishStew.id);
    const names = db.tables.foods!.map((row) => row.name);
    assert.ok(names.includes("Nigerian stew") && names.includes("Mackerel, flesh only, raw"));
    const linked = db.tables.recipe_ingredients!.filter((row) => row.recipe_food_id === id);
    assert.equal(linked.length, 2);
    assert.ok(linked.every((row) => db.tables.foods!.some((food) => food.id === row.ingredient_food_id)));
    assert.equal(
      db.tables.food_portions!.filter((row) => row.food_id === id).length,
      CATALOG_PORTIONS.filter((portion) => portion.foodId === id).length,
    );

    const before = db.writes();
    await syncCatalogFood(db.client, fishStew);
    assert.equal(db.writes(), before);
  });

  it("updates an old row in place, so diary entries still point at it", async () => {
    const db = fakeDb();
    db.tables.foods!.push({
      id: "old-id", source: "recipe", source_ref: "recipe:stew", name: "Tomato stew",
      aliases: ["stew"], kcal_per_100g: 89.1, owner_id: null, deleted_at: null,
    });
    assert.equal(await syncCatalogFood(db.client, dish("recipe:stew")), "old-id");
    assert.equal(db.tables.foods!.find((row) => row.id === "old-id")!.name, "Nigerian stew");
  });

  it("only knows foods that ship with the app", async () => {
    assert.equal(await catalogFood("00000000-0000-4000-8000-000000000000"), null);
  });
});

describe("signed-in search", () => {
  const own = {
    ...dish("recipe:stew"), id: "mine", name: "Mum's stew", aliases: [], source: "user", source_ref: null,
  } as unknown as FoodSummary;
  const stew = dish("recipe:stew");

  it("shows shipped foods the server does not have yet, and the user's own", async () => {
    const hits = await shippedHits("stew", 25);
    const names = mergeWithCatalog("stew", hits, [own], [], 25).map((food) => food.name);
    assert.equal(names[0], "Nigerian stew");
    assert.ok(names.includes("Mum's stew") && names.includes("Fish stew"));
  });

  it("uses the server's id only when its row is up to date", async () => {
    const hits = await shippedHits("stew", 5);
    const row = { id: "server-id", source: "recipe", source_ref: "recipe:stew", name: stew.name, kcal_per_100g: stew.kcal_per_100g };
    assert.equal(mergeWithCatalog("stew", hits, [], [row], 5)[0]!.id, "server-id");
    assert.equal(mergeWithCatalog("stew", hits, [], [{ ...row, name: "Tomato stew" }], 5)[0]!.id, stew.id);
  });
});
