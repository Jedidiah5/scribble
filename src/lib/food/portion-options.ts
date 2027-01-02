"use client";

import { getDb } from "@/lib/db/dexie";
import { saveLocalPortion } from "@/lib/local/catalog";

import { typicalPortion, type CountPortion } from "./count-portions";
import { fetchOffByBarcode } from "./off";
import { fetchPortionsForUser } from "./portions";
import type { FoodPortion, FoodSummary } from "./types";

const PACK_ID = "pack:";
/** A usual size for this kind of product, when the pack does not say. */
const KIND_ID = "kind:";
const LOOKUP_MS = 2000;

const checkedKey = (foodId: string) => `packSize2:${foodId}`;

/** Keeps what the pack says on this phone, and notes that the pack was checked. */
export async function savePackPortions(
  foodId: string,
  portions: CountPortion[],
): Promise<void> {
  for (const portion of portions) {
    await saveLocalPortion({
      id: `${portion.from === "pack" ? PACK_ID : KIND_ID}${foodId}:${portion.unit}`,
      foodId,
      ownerId: null,
      unit_name: portion.unit,
      grams: portion.grams,
      calibrated: false,
    });
  }
  await getDb().syncMeta.put({
    key: checkedKey(foodId),
    lastPulledAt: new Date().toISOString(),
  });
}

/**
 * Foods scanned before packs were read, or by someone else, have no pack sizes
 * on this phone. Asks once per product, and never holds up the scan for long.
 */
export async function ensurePackPortions(
  foodId: string,
  barcode: string,
): Promise<void> {
  if (!navigator.onLine) return;
  if (await getDb().syncMeta.get(checkedKey(foodId))) return;
  const lookup = fetchOffByBarcode(barcode).then((off) => {
    if (off.ok) return savePackPortions(foodId, off.food.portions ?? []);
    if (off.reason !== "error") return savePackPortions(foodId, []);
  });
  await Promise.race([
    lookup.catch(() => {}),
    new Promise((resolve) => setTimeout(resolve, LOOKUP_MS)),
  ]);
}

/** Measures that say little about how the food is served, so they are offered last. */
const VAGUE = ["serving spoon", "cooking spoon", "cup", "handful", "tablespoon", "teaspoon", "derica", "fl oz", "oz", "serving"];

/** Whole things and plates first: a wrap or a piece is easier to picture than a cup. */
const clearestFirst = (a: FoodPortion, b: FoodPortion) =>
  VAGUE.indexOf(a.unit_name.toLowerCase()) - VAGUE.indexOf(b.unit_name.toLowerCase());

function guess(food: FoodSummary): FoodPortion[] {
  const typical = typicalPortion(food.name);
  return typical
    ? [
        {
          id: `typical:${typical.unit}`,
          unit_name: typical.unit,
          grams: typical.grams,
          calibrated: false,
          from: "typical",
        },
      ]
    : [];
}

/** Available straight away, before anything is loaded. */
export const quickPortions = guess;

/**
 * Every way to count this food, best first. A weight the person measured beats
 * the pack, the pack beats the food tables, and a typical size comes last.
 */
export async function fetchPortionOptions(
  food: FoodSummary,
): Promise<FoodPortion[]> {
  const [known, saved] = await Promise.all([
    fetchPortionsForUser(food.id).catch(() => [] as FoodPortion[]),
    getDb().localPortions.where("foodId").equals(food.id).toArray(),
  ]);
  const pack: FoodPortion[] = saved
    .filter((row) => row.id.startsWith(PACK_ID))
    .map((row) => ({
      id: row.id,
      unit_name: row.unit_name,
      grams: row.grams,
      calibrated: false,
      from: "pack",
    }));
  const own = known.filter((portion) => portion.calibrated);
  const tables = known
    .filter((portion) => !portion.calibrated && !/^(pack|kind):/.test(portion.id))
    .sort(clearestFirst);
  const onePiece = pack.filter((portion) => portion.unit_name !== "pack");
  const wholePack = pack.filter((portion) => portion.unit_name === "pack");
  // The pack already says how to count it, so there is no need to guess.
  const kind: FoodPortion[] = saved
    .filter((row) => row.id.startsWith(KIND_ID))
    .map((row) => ({ id: row.id, unit_name: row.unit_name, grams: row.grams, calibrated: false, from: "typical" }));
  const typical = onePiece.length > 0 || tables.length > 0 ? [] : [...guess(food), ...kind];

  const byUnit = new Map<string, FoodPortion>();
  for (const portion of [...own, ...onePiece, ...tables, ...typical, ...wholePack]) {
    const key = portion.unit_name.toLowerCase();
    if (!byUnit.has(key)) byUnit.set(key, portion);
  }
  return [...byUnit.values()];
}
