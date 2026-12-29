"use client";

import { canUseRemoteBackend } from "@/lib/auth/app-user";
import { tryCreateClient } from "@/lib/supabase/client";

import { fetchOffByBarcode } from "./off";
import type { FoodSummary } from "./types";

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
    name: row.name,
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

/** Local foods table lookup by barcode (shared + own). */
export async function lookupFoodByBarcode(
  barcode: string,
): Promise<FoodSummary | null> {
  const code = barcode.replace(/\D/g, "");
  if (!code) return null;

  if (!canUseRemoteBackend()) return null;
  const supabase = tryCreateClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("foods")
    .select(
      "id, name, brand, aliases, region, source, confidence, kcal_per_100g, protein_per_100g, carbs_per_100g, fat_per_100g, fibre_per_100g, is_recipe",
    )
    .eq("barcode", code)
    .is("deleted_at", null)
    .limit(1)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data ? mapRow(data) : null;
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
 * Resolve a scanned barcode: local first, then OFF + ingest.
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
    return { status: "local", food: local, calledOff: false };
  }

  const off = await fetchOffByBarcode(code);
  if (!off.ok) {
    return {
      status: "manual",
      barcode: code,
      calledOff: true,
      message: off.message,
    };
  }

  const ingestRes = await fetch("/api/foods/ingest", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      barcode: off.food.barcode,
      name: off.food.name,
      brand: off.food.brand,
      region: off.food.region,
      source: "off",
      source_ref: off.food.source_ref,
      confidence: "label",
      kcal_per_100g: off.food.kcal_per_100g,
      protein_per_100g: off.food.protein_per_100g,
      carbs_per_100g: off.food.carbs_per_100g,
      fat_per_100g: off.food.fat_per_100g,
      fibre_per_100g: off.food.fibre_per_100g,
    }),
  });

  const ingestJson: unknown = await ingestRes.json();
  if (!ingestRes.ok) {
    const message =
      typeof ingestJson === "object" &&
      ingestJson &&
      "error" in ingestJson &&
      typeof (ingestJson as { error: unknown }).error === "string"
        ? (ingestJson as { error: string }).error
        : "Ingest failed";

    // Sanity fail or validation — offer manual with OFF draft
    return {
      status: "manual",
      barcode: code,
      calledOff: true,
      message,
      draft: {
        name: off.food.name,
        brand: off.food.brand,
        kcalPer100g: off.food.kcal_per_100g,
        proteinPer100g: off.food.protein_per_100g,
        carbsPer100g: off.food.carbs_per_100g,
        fatPer100g: off.food.fat_per_100g,
        fibrePer100g: off.food.fibre_per_100g,
      },
    };
  }

  const food = (ingestJson as { food: FoodSummary }).food;
  return { status: "ingested", food, calledOff: true };
}
