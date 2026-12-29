import { displayWeight, type WeightUnit } from "@/lib/nutrition/units";

/** Live session clock: `9s`, `1:05`, or `1:02:03`. */
export function formatWorkoutDuration(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }
  if (minutes > 0) {
    return `${minutes}:${String(seconds).padStart(2, "0")}`;
  }
  return `${seconds}s`;
}

/** Previous-column label, e.g. `80kg x 7`, or `-` when there is no history. */
export function formatPreviousSet(
  weightKg: number | null | undefined,
  reps: number | null | undefined,
  unit: WeightUnit,
): string {
  if (weightKg == null && reps == null) return "-";
  if (weightKg == null) return `${reps} reps`;
  const weight = displayWeight(weightKg, unit);
  if (reps == null) return `${weight}${unit}`;
  return `${weight}${unit} x ${reps}`;
}

/** Rest pill label. Zero or missing rest is OFF. */
export function formatRestLabel(restS: number | null | undefined): string {
  if (restS == null || restS <= 0) return "Rest: OFF";
  const minutes = Math.floor(restS / 60);
  const seconds = restS % 60;
  if (minutes === 0) return `Rest: ${seconds}s`;
  return `Rest: ${minutes}:${String(seconds).padStart(2, "0")}`;
}

export const REST_PRESETS_S = [0, 30, 60, 90, 120, 150, 180, 240, 300] as const;
