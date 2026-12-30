"use client";

import { canUseRemoteBackend, getAppUser } from "@/lib/auth/app-user";
import { randomUUID } from "@/lib/id";
import { listLocalPortions, saveLocalPortion } from "@/lib/local/catalog";
import { tryCreateClient } from "@/lib/supabase/client";
import { z } from "zod";

import { catalogPortions } from "./server-catalog";
import type { FoodPortion } from "./types";

const calibrateSchema = z.object({
  foodId: z.string().uuid(),
  unitName: z.string().trim().min(1).max(40),
  grams: z.number().positive().max(5000),
  portionId: z.string().uuid().optional(),
});

/** Shared + own portions; own calibrated rows win for the same unit_name. */
export async function fetchPortionsForUser(
  foodId: string,
): Promise<FoodPortion[]> {
  if (!canUseRemoteBackend()) return listLocalPortions(foodId);
  const supabase = tryCreateClient();
  const user = await getAppUser();
  if (!supabase) return listLocalPortions(foodId);

  const { data, error } = await supabase
    .from("food_portions")
    .select("id, unit_name, grams, calibrated, owner_id")
    .eq("food_id", foodId)
    .is("deleted_at", null)
    .order("unit_name");

  if (error) throw new Error(error.message);

  const byUnit = new Map<string, FoodPortion & { owner_id: string | null }>();
  for (const row of data ?? []) {
    const key = row.unit_name.toLowerCase();
    const mapped = {
      id: row.id,
      unit_name: row.unit_name,
      grams: Number(row.grams),
      calibrated: row.calibrated,
      owner_id: row.owner_id,
    };
    const existing = byUnit.get(key);
    if (!existing) {
      byUnit.set(key, mapped);
      continue;
    }
    // Prefer the signed-in user's calibrated (or any own) row
    if (user && row.owner_id === user.id) {
      byUnit.set(key, mapped);
    } else if (
      user &&
      existing.owner_id !== user.id &&
      row.calibrated &&
      !existing.calibrated
    ) {
      byUnit.set(key, mapped);
    }
  }

  if (byUnit.size === 0) return catalogPortions(foodId);
  return [...byUnit.values()].map(({ owner_id: _o, ...rest }) => rest);
}

/** Weigh once: save a private calibrated portion for this user. */
export async function saveCalibratedPortion(raw: {
  foodId: string;
  unitName: string;
  grams: number;
  portionId?: string;
}): Promise<{ ok: true; portion: FoodPortion } | { ok: false; error: string }> {
  const parsed = calibrateSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid portion",
    };
  }

  const user = await getAppUser();
  if (!user) return { ok: false, error: "Not signed in" };

  if (!canUseRemoteBackend()) {
    const { foodId, unitName, grams, portionId } = parsed.data;
    const id = portionId ?? randomUUID();
    await saveLocalPortion({
      id,
      foodId,
      ownerId: user.id,
      unit_name: unitName,
      grams,
      calibrated: true,
    });
    return {
      ok: true,
      portion: { id, unit_name: unitName, grams, calibrated: true },
    };
  }

  const supabase = tryCreateClient();
  if (!supabase) return { ok: false, error: "Not signed in" };

  const { foodId, unitName, grams, portionId } = parsed.data;

  // If calibrating an existing shared portion, insert/update the user's own row
  const { data: existingOwn } = await supabase
    .from("food_portions")
    .select("id")
    .eq("food_id", foodId)
    .eq("owner_id", user.id)
    .eq("unit_name", unitName)
    .is("deleted_at", null)
    .maybeSingle();

  const id = existingOwn?.id ?? portionId ?? randomUUID();

  if (existingOwn?.id) {
    const { error } = await supabase
      .from("food_portions")
      .update({
        grams,
        calibrated: true,
        updated_at: new Date().toISOString(),
      })
      .eq("id", existingOwn.id)
      .eq("owner_id", user.id);
    if (error) return { ok: false, error: error.message };
  } else {
    // Never update a shared row — always write a private copy
    const { error } = await supabase.from("food_portions").insert({
      id: randomUUID(),
      food_id: foodId,
      owner_id: user.id,
      unit_name: unitName,
      grams,
      calibrated: true,
    });
    if (error) return { ok: false, error: error.message };
  }

  return {
    ok: true,
    portion: { id, unit_name: unitName, grams, calibrated: true },
  };
}
