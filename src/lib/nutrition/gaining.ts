import type { Goal } from "./targets";

/** Eating to gain: the target is a line to reach, not one to stay under. */
export function isGaining(goal: string | null | undefined): boolean {
  return goal === "build";
}

export const GOAL_LABELS: Record<Goal, string> = {
  lose: "Lose fat",
  maintain: "Stay the same",
  build: "Gain weight",
  recomp: "Recomp",
};

/** The words under the big number on Today, and whether it is a warning. */
export function kcalStatus(
  kcalLeft: number,
  gaining: boolean,
): { label: string; warn: boolean } {
  if (gaining) {
    return { label: kcalLeft > 0 ? "kcal to go" : "kcal past your goal", warn: false };
  }
  return kcalLeft < 0
    ? { label: "kcal over", warn: true }
    : { label: "kcal left", warn: false };
}

export type WeighIn = { date: string; kg: number };

const DAY_MS = 86_400_000;
const TREND_DAYS = 28;
/** Weight swings by a kilo or more in a day, so a shorter gap says nothing. */
const MIN_SPAN_DAYS = 7;

/** Kilos a week over the last four weeks, from a straight line through the weigh-ins. */
export function weeklyWeightChange(weighIns: WeighIn[], today: string): number | null {
  const now = Date.parse(`${today}T12:00:00Z`);
  const points = weighIns
    .map(({ date, kg }) => ({ day: (Date.parse(`${date}T12:00:00Z`) - now) / DAY_MS, kg }))
    .filter(({ day }) => day <= 0 && day >= -TREND_DAYS);
  const days = points.map((point) => point.day);
  if (points.length < 2 || Math.max(...days) - Math.min(...days) < MIN_SPAN_DAYS) return null;

  const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;
  const midDay = mean(days);
  const midKg = mean(points.map((point) => point.kg));
  let across = 0;
  let along = 0;
  for (const { day, kg } of points) {
    across += (day - midDay) * (kg - midKg);
    along += (day - midDay) ** 2;
  }
  return (across / along) * 7;
}

/** Close enough to the plan that changing anything would be guesswork. */
const ON_PLAN_KG = 0.15;

export type GainCheck = "unknown" | "slow" | "on-plan" | "fast";

export function checkGain(change: number | null, planKgWeek: number): GainCheck {
  if (change == null) return "unknown";
  if (change < planKgWeek - ON_PLAN_KG) return "slow";
  if (change > planKgWeek + ON_PLAN_KG * 2) return "fast";
  return "on-plan";
}

export type TopUp = {
  /** Exact name in the food list, so a tap finds it. */
  food: string;
  label: string;
  grams: number;
  kcal: number;
};

/** Small to eat, high in calories, and easy to find in a UK shop. */
export const TOP_UPS: TopUp[] = [
  { food: "Peanut butter, smooth", label: "2 tablespoons of peanut butter", grams: 30, kcal: 182 },
  { food: "Milk, whole, pasteurised, average", label: "A glass of whole milk", grams: 250, kcal: 158 },
  { food: "Trail mix", label: "A handful of trail mix", grams: 50, kcal: 216 },
  { food: "Eggs, chicken, whole, boiled", label: "2 boiled eggs", grams: 100, kcal: 143 },
  { food: "Peanuts, dry roasted", label: "A handful of peanuts", grams: 30, kcal: 177 },
  { food: "Yogurt, Greek style, plain", label: "A bowl of Greek yogurt", grams: 150, kcal: 200 },
  { food: "Cheese, Cheddar, English", label: "A chunk of cheddar", grams: 40, kcal: 166 },
  { food: "Bread, white, average", label: "2 slices of toast", grams: 80, kcal: 189 },
  { food: "Avocado, Hass, flesh only", label: "Half an avocado", grams: 75, kcal: 128 },
];

const MAX_TOP_UPS = 3;

/** Up to three ideas that fit what is left today. The list moves on each day. */
export function topUpsFor(kcalLeft: number, date: string): TopUp[] {
  const start = Math.floor(Date.parse(`${date}T12:00:00Z`) / DAY_MS) % TOP_UPS.length;
  const order = [...TOP_UPS.slice(start), ...TOP_UPS.slice(0, start)];
  const picked: TopUp[] = [];
  let room = kcalLeft;
  for (const item of order) {
    if (picked.length === MAX_TOP_UPS || room <= 0) break;
    if (item.kcal > room + 100) continue;
    picked.push(item);
    room -= item.kcal;
  }
  return picked;
}
