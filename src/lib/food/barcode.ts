"use client";

import { canUseRemoteBackend } from "@/lib/auth/app-user";
import { getLocalFoodByBarcode, saveLocalFood } from "@/lib/local/catalog";
import { tryCreateClient } from "@/lib/supabase/client";

import { offMissNeedsManual } from "./external-food";
import { fetchOffByBarcode } from "./off";
import { ensurePackPortions, savePackPortions } from "./portion-options";
import { foodName } from "./product-name";
import { saveOffFood } from "./save-external";
import type { FoodSummary } from "./types";
import {
  BARCODE_LOOKUP_FAILED,
  MANUAL_LABEL_MESSAGE,
} from "./user-copy";

function mapRow(row: {
  id: string;
  name: string;
  brand: string | null;
  aliases: string[] | null;
  region: string;
  source: string;
  confidence: string;
  kcal_per_100g: number | string;
  protein_per_100g: number | string;
  carbs_per_100g: number | string;
  fat_per_100g: number | string;
  fibre_per_100g: number | string;
  is_recipe: boolean;
}): FoodSummary {
  return {
    id: row.id,
    name: foodName(row),
    brand: row.brand,
    aliases: row.aliases ?? [],
    region: row.region,
    source: row.source,
    confidence: row.confidence as FoodSummary["confidence"],
    kcal_per_100g: Number(row.kcal_per_100g),
    protein_per_100g: Number(row.protein_per_100g),
    carbs_per_100g: Number(row.carbs_per_100g),
    fat_per_100g: Number(row.fat_per_100g),
    fibre_per_100g: Number(row.fibre_per_100g),
    is_recipe: row.is_recipe,
  };
}

async function lookupRemoteFoodByBarcode(
  barcode: string,
): Promise<FoodSummary | null> {
  if (!canUseRemoteBackend()) return null;
  const supabase = tryCreateClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("foods")
    .select(
      "id, name, brand, aliases, region, source, confidence, kcal_per_100g, protein_per_100g, carbs_per_100g, fat_per_100g, fibre_per_100g, is_recipe",
    )
    .eq("barcode", barcode)
    .is("deleted_at", null)
    .limit(1)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) return null;
  const food = mapRow(data);
  await saveLocalFood({ ...food, ownerId: null, barcode });
  return food;
}

/** Local Dexie first, then shared `foods` when the server is available. */
export async function lookupFoodByBarcode(
  barcode: string,
): Promise<FoodSummary | null> {
  const code = barcode.replace(/\D/g, "");
  if (!code) return null;

  const local = await getLocalFoodByBarcode(code);
  if (local) return local;
  return lookupRemoteFoodByBarcode(code);
}

export type ResolveBarcodeResult =
  | { status: "local"; food: FoodSummary; calledOff: false }
  | { status: "ingested"; food: FoodSummary; calledOff: true }
  | {
      status: "manual";
      barcode: string;
      calledOff: boolean;
      message: string;
      draft?: {
        name?: string;
        brand?: string | null;
        kcalPer100g?: number;
        proteinPer100g?: number;
        carbsPer100g?: number;
        fatPer100g?: number;
        fibrePer100g?: number;
      };
    }
  | { status: "error"; message: string; calledOff: boolean };

/**
 * Resolve a scanned barcode: local first, then OFF.
 * A complete OFF product is saved locally (and cached server-side when signed in).
 * Second scan of a cached product never hits OFF (calledOff: false).
 */
export async function resolveBarcode(
  barcode: string,
): Promise<ResolveBarcodeResult> {
  const code = barcode.replace(/\D/g, "");
  if (code.length < 8) {
    return { status: "error", message: "Barcode looks invalid", calledOff: false };
  }

  const local = await lookupFoodByBarcode(code);
  if (local) {
    if (local.source === "off") await ensurePackPortions(local.id, code);
    return { status: "local", food: local, calledOff: false };
  }

  const off = await fetchOffByBarcode(code);
  if (!off.ok) {
    console.info("OFF barcode lookup", off.reason, off.message);
    if (offMissNeedsManual(off.reason)) {
      return {
        status: "manual",
        barcode: code,
        calledOff: true,
        message: MANUAL_LABEL_MESSAGE,
      };
    }
    return {
      status: "error",
      message: BARCODE_LOOKUP_FAILED,
      calledOff: true,
    };
  }

  const food = await saveOffFood(off.food);
  await savePackPortions(food.id, off.food.portions ?? []);
  return { status: "ingested", food, calledOff: true };
}
