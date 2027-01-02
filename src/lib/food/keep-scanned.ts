import "server-only";

import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/types/database";
import type { IngestFoodInput } from "./ingest-schema";
import { fetchOffByBarcode } from "./off";
import { foodName } from "./product-name";
import { macrosWithinAtwater } from "./sanity";
import type { FoodSummary } from "./types";

type Admin = SupabaseClient<Database>;

const FIELDS =
  "id, name, brand, aliases, region, source, confidence, kcal_per_100g, protein_per_100g, carbs_per_100g, fat_per_100g, fibre_per_100g, is_recipe";

type Row = Pick<
  Database["public"]["Tables"]["foods"]["Row"],
  | "id"
  | "name"
  | "brand"
  | "aliases"
  | "region"
  | "source"
  | "confidence"
  | "kcal_per_100g"
  | "protein_per_100g"
  | "carbs_per_100g"
  | "fat_per_100g"
  | "fibre_per_100g"
  | "is_recipe"
>;

export class FoodNumbersWrong extends Error {}

export const toFood = (row: Row): FoodSummary => ({
  ...row,
  name: foodName(row),
  aliases: row.aliases ?? [],
  confidence: row.confidence as FoodSummary["confidence"],
  kcal_per_100g: Number(row.kcal_per_100g),
  protein_per_100g: Number(row.protein_per_100g),
  carbs_per_100g: Number(row.carbs_per_100g),
  fat_per_100g: Number(row.fat_per_100g),
  fibre_per_100g: Number(row.fibre_per_100g),
});

/** The shared food for a barcode, or this person's own. Never somebody else's. */
async function find(admin: Admin, userId: string, barcode: string): Promise<Row | null> {
  for (const owner of [null, userId]) {
    const query = admin.from("foods").select(FIELDS).eq("barcode", barcode).is("deleted_at", null);
    const { data, error } = await (owner ? query.eq("owner_id", owner) : query.is("owner_id", null))
      .limit(1)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (data) return data;
  }
  return null;
}

/**
 * Only the barcode is trusted for something everyone will see. The name and
 * numbers are fetched again here, because the request could say anything.
 */
export async function keepScannedFood(
  admin: Admin,
  userId: string,
  input: IngestFoodInput,
  lookUp: typeof fetchOffByBarcode = fetchOffByBarcode,
): Promise<{ row: Row; created: boolean }> {
  const existing = await find(admin, userId, input.barcode);
  if (existing) return { row: existing, created: false };

  const product = input.source === "off" ? await lookUp(input.barcode) : null;
  const shared = product?.ok ? product.food : null;
  const numbers = shared ?? input;
  if (!macrosWithinAtwater(numbers)) {
    throw new FoodNumbersWrong("Those calories don't match the protein, carbs and fat.");
  }

  const row = {
    name: numbers.name.slice(0, 200),
    brand: numbers.brand?.slice(0, 120) ?? null,
    region: numbers.region,
    source: shared ? "off" : "user",
    source_ref: shared ? shared.source_ref : `label:${input.barcode}`,
    confidence: "label",
    kcal_per_100g: numbers.kcal_per_100g,
    protein_per_100g: numbers.protein_per_100g,
    carbs_per_100g: numbers.carbs_per_100g,
    fat_per_100g: numbers.fat_per_100g,
    fibre_per_100g: numbers.fibre_per_100g,
    owner_id: shared ? null : userId,
    is_recipe: false,
  };
  const add = (over: { owner_id?: string; barcode: string | null }) =>
    admin
      .from("foods")
      .insert({ id: randomUUID(), ...row, ...over })
      .select(FIELDS)
      .single();

  const added = await add({ barcode: input.barcode });
  if (!added.error) return { row: added.data, created: true };
  if (added.error.code !== "23505") throw new Error(added.error.message);

  // Someone scanned it a moment ago, or a person's own food holds this barcode.
  const raced = await find(admin, userId, input.barcode);
  if (raced) return { row: raced, created: false };
  const own = await add({ owner_id: userId, barcode: null });
  if (own.error) throw new Error(own.error.message);
  return { row: own.data, created: true };
}
