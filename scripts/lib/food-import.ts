import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";

import type { Database } from "../../src/types/database";
import { loadEnvFile } from "./env";

export type FoodRegion = "NG" | "UK" | "US" | "OTHER";
export type FoodSource = "wafct" | "cofid" | "off" | "usda" | "user" | "recipe";
export type FoodConfidence = "lab" | "recipe" | "label" | "estimate";

export type FoodRow = {
  name: string;
  brand: string | null;
  barcode: string | null;
  aliases: string[];
  region: FoodRegion;
  source: FoodSource;
  source_ref: string;
  kcal_per_100g: number;
  protein_per_100g: number;
  carbs_per_100g: number;
  fat_per_100g: number;
  fibre_per_100g: number;
  confidence: FoodConfidence;
  owner_id: null;
  is_recipe: boolean;
  cooked_yield_g: number | null;
};

/**
 * Parse a nutrient cell from CoFID / WAFCT.
 * Tr / trace → 0; N / blank → null; [x] estimated brackets → number.
 */
export function parseNutrient(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }
  let s = String(value).trim();
  if (!s) return null;
  if (/^(tr|trace)$/i.test(s)) return 0;
  if (/^n$/i.test(s)) return null;
  // WAFCT wraps some estimated values in [brackets]
  if (s.startsWith("[") && s.endsWith("]")) {
    s = s.slice(1, -1).trim();
  }
  const n = Number(s.replace(/,/g, ""));
  return Number.isFinite(n) ? n : null;
}

export function requireNutrient(value: unknown, fallback = 0): number {
  return parseNutrient(value) ?? fallback;
}

export function createScriptAdminClient(): SupabaseClient<Database> {
  loadEnvFile();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error(
      "Need NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY",
    );
  }
  return createClient<Database>(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

/** Upsert shared foods by (source, source_ref). */
export async function upsertFoodsBySourceRef(
  supabase: SupabaseClient<Database>,
  rows: FoodRow[],
  batchSize = 100,
): Promise<{ inserted: number; updated: number }> {
  let inserted = 0;
  let updated = 0;

  for (let i = 0; i < rows.length; i += batchSize) {
    const batch = rows.slice(i, i + batchSize);
    const refs = batch.map((r) => r.source_ref);
    const source = batch[0]?.source;
    if (!source) continue;

    const { data: existing, error: selectError } = await supabase
      .from("foods")
      .select("id, source_ref")
      .eq("source", source)
      .in("source_ref", refs)
      .is("deleted_at", null);

    if (selectError) {
      throw new Error(`Select existing foods failed: ${selectError.message}`);
    }

    const byRef = new Map(
      (existing ?? []).map((row) => [row.source_ref as string, row.id as string]),
    );

    const toInsert = [];
    const toUpdate: { id: string; row: FoodRow }[] = [];

    for (const row of batch) {
      const id = byRef.get(row.source_ref);
      if (id) toUpdate.push({ id, row });
      else toInsert.push({ id: randomUUID(), ...row });
    }

    if (toInsert.length > 0) {
      const { error } = await supabase.from("foods").insert(toInsert);
      if (error) throw new Error(`Insert foods failed: ${error.message}`);
      inserted += toInsert.length;
    }

    for (const { id, row } of toUpdate) {
      const { error } = await supabase
        .from("foods")
        .update({
          name: row.name,
          brand: row.brand,
          aliases: row.aliases,
          region: row.region,
          kcal_per_100g: row.kcal_per_100g,
          protein_per_100g: row.protein_per_100g,
          carbs_per_100g: row.carbs_per_100g,
          fat_per_100g: row.fat_per_100g,
          fibre_per_100g: row.fibre_per_100g,
          confidence: row.confidence,
          owner_id: null,
          is_recipe: row.is_recipe,
          cooked_yield_g: row.cooked_yield_g,
          updated_at: new Date().toISOString(),
        })
        .eq("id", id);
      if (error) throw new Error(`Update food ${id} failed: ${error.message}`);
      updated += 1;
    }

    process.stdout.write(
      `\r  upserted ${Math.min(i + batch.length, rows.length)}/${rows.length}`,
    );
  }

  process.stdout.write("\n");
  return { inserted, updated };
}
