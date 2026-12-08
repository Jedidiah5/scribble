"use client";

import { createClient } from "@/lib/supabase/client";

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
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Not signed in" };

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
  if (!data?.length) {
    return { ok: false, error: `Nothing logged for that ${input.meal}` };
  }

  let count = 0;
  for (const row of data) {
    const result = await saveFoodLog({
      date: input.toDate,
      meal: input.meal,
      foodId: row.food_id as string,
      grams: Number(row.grams),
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
