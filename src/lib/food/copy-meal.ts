"use client";

import { repeatFoodLogs, type fetchDayLogs } from "./save-log";
import type { Meal } from "./types";

function shiftDate(iso: string, days: number): string {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/**
 * Copy one meal to another day. `source` is that day's diary, which the screen
 * fetches ahead of time so the tap itself has nothing to wait for.
 */
export async function copyMeal(input: {
  source: ReturnType<typeof fetchDayLogs>;
  toDate: string;
  meal: Meal;
}): Promise<{ ok: true; count: number } | { ok: false; error: string }> {
  try {
    const day = await input.source;
    if (!day.ok) return day;
    const rows = day.logs.filter((row) => row.meal === input.meal && row.food_id);
    if (rows.length === 0) return { ok: false, error: `Nothing logged for that ${input.meal}` };
    await repeatFoodLogs(rows, input.toDate);
    return { ok: true, count: rows.length };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Could not copy that meal" };
  }
}

export function yesterdayOf(iso: string): string {
  return shiftDate(iso, -1);
}
