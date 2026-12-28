import type { Meal } from "./types";

/** Pick the meal a one-tap log should open, based on local clock time. */
export function activeMealForHour(hour: number): Meal {
  if (hour < 11) return "breakfast";
  if (hour < 15) return "lunch";
  if (hour < 21) return "dinner";
  return "snack";
}

export function activeMealNow(now = new Date()): Meal {
  return activeMealForHour(now.getHours());
}
