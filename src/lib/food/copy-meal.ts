"use client";

import { canUseRemoteBackend, getAppUser } from "@/lib/auth/app-user";
import { getDb } from "@/lib/db/dexie";
import { tryCreateClient } from "@/lib/supabase/client";

import { saveFoodLog } from "./save-log";
import type { Meal } from "./types";

function shiftDate(iso: string, days: number): string {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Copy yesterday's (or any prior) meal into the target date as new log lines. */
export async function copyMealFromDate(input: {
  fromDate: string;
  toDate: string;
  meal: Meal;
}): Promise<{ ok: true; count: number } | { ok: false; error: string }> {
  const user = await getAppUser();
  if (!user) return { ok: false, error: "Not signed in" };

  let rows: { food_id: string; grams: number; portion_label: string | null }[] =
    [];

  if (!canUseRemoteBackend()) {
    const cached = await getDb()
      .foodLogs.where({ userId: user.id, date: input.fromDate })
      .filter((r) => r.deletedAt == null && r.meal === input.meal && !!r.food_id)
      .toArray();
    rows = cached.map((r) => ({
      food_id: r.food_id as string,
      grams: r.grams,
      portion_label: r.portion_label,
    }));
  } else {
    const supabase = tryCreateClient();
    if (!supabase) return { ok: false, error: "Scribble's server is not connected." };
    const { data, error } = await supabase
      .from("food_logs")
      .select("food_id, grams, portion_label")
      .eq("user_id", user.id)
      .eq("date", input.fromDate)
      .eq("meal", input.meal)
      .is("deleted_at", null)
      .not("food_id", "is", null)
      .order("created_at", { ascending: true });

    if (error) return { ok: false, error: error.message };
    rows = (data ?? [])
      .filter((row) => row.food_id)
      .map((row) => ({
        food_id: row.food_id as string,
        grams: Number(row.grams),
        portion_label: row.portion_label,
      }));
  }

  if (!rows.length) {
    return { ok: false, error: `Nothing logged for that ${input.meal}` };
  }

  let count = 0;
  for (const row of rows) {
    const result = await saveFoodLog({
      date: input.toDate,
      meal: input.meal,
      foodId: row.food_id,
      grams: row.grams,
      portionLabel: row.portion_label,
    });
    if (!result.ok) return { ok: false, error: result.error };
    count += 1;
  }
  return { ok: true, count };
}

export function yesterdayOf(iso: string): string {
  return shiftDate(iso, -1);
}
