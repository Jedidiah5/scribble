import { mifflinStJeor, type Sex } from "./bmr";

export type Goal = "lose" | "maintain" | "build" | "recomp";
export type TargetMode = "fixed" | "dynamic";
export type ActivityLevel =
  | "sedentary"
  | "light"
  | "moderate"
  | "active"
  | "very_active";
export type PaceLabel = "gentle" | "steady" | "fast";

/** Standard activity multipliers (fixed mode includes training in lifestyle). */
export const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

/** kg/week before the 1% bodyweight cap. */
export const PACE_KG_WEEK: Record<PaceLabel, number> = {
  gentle: 0.25,
  steady: 0.5,
  fast: 0.75,
};

/** ≈ kcal in 1 kg body fat. */
export const KCAL_PER_KG = 7700;

export function safetyFloorKcal(sex: Sex): number {
  return sex === "male" ? 1500 : 1200;
}

/** Cap loss/gain pace at 1% of bodyweight per week. */
export function cappedPaceKgWeek(weightKg: number, requestedKgWeek: number): number {
  const cap = weightKg * 0.01;
  return Math.min(Math.abs(requestedKgWeek), cap);
}

export function paceFromLabel(
  label: PaceLabel,
  weightKg: number,
): { requested: number; capped: number } {
  const requested = PACE_KG_WEEK[label];
  return { requested, capped: cappedPaceKgWeek(weightKg, requested) };
}

export function dailyKcalDelta(paceKgWeek: number, goal: Goal): number {
  const daily = (paceKgWeek * KCAL_PER_KG) / 7;
  if (goal === "lose") return -daily;
  if (goal === "build") return daily;
  if (goal === "recomp") return -daily * 0.35; // mild cut while building
  return 0;
}

export function defaultProteinGPerKg(goal: Goal): number {
  switch (goal) {
    case "build":
      return 2.0;
    case "lose":
    case "recomp":
      return 1.8;
    default:
      return 1.6;
  }
}

export const MIN_FAT_G_PER_KG = 0.6;

/** More fat when gaining: it is the easiest way to fit in the extra calories. */
export function defaultFatGPerKg(goal: Goal): number {
  return goal === "build" ? 1 : MIN_FAT_G_PER_KG;
}

export type TargetsInput = {
  weightKg: number;
  heightCm: number;
  ageYears: number;
  sex: Sex;
  goal: Goal;
  activityLevel: ActivityLevel;
  targetMode: TargetMode;
  /** Absolute kg/week already capped by caller when from a pace label. */
  paceKgWeek: number;
  proteinGPerKg?: number;
  fatGPerKg?: number;
};

export type TargetsResult = {
  bmr: number;
  /** Fixed: BMR × activity. Dynamic: BMR × 1.2 (workouts/steps earn later). */
  tdeeBaseline: number;
  kcalTarget: number;
  proteinG: number;
  fatG: number;
  carbsG: number;
  belowFloor: boolean;
  floorKcal: number;
  why: {
    bmr: string;
    tdee: string;
    kcal: string;
    protein: string;
    fat: string;
    carbs: string;
  };
};

function round0(n: number): number {
  return Math.round(n);
}

export function computeTargets(input: TargetsInput): TargetsResult {
  const bmr = mifflinStJeor(input);
  const floorKcal = safetyFloorKcal(input.sex);

  const tdeeBaseline =
    input.targetMode === "dynamic"
      ? bmr * 1.2
      : bmr * ACTIVITY_MULTIPLIERS[input.activityLevel];

  const delta =
    input.goal === "maintain"
      ? 0
      : dailyKcalDelta(input.paceKgWeek, input.goal);

  let kcalTarget = tdeeBaseline + delta;
  let belowFloor = false;
  if (kcalTarget < floorKcal) {
    kcalTarget = floorKcal;
    belowFloor = true;
  }

  const proteinPerKg = input.proteinGPerKg ?? defaultProteinGPerKg(input.goal);
  const fatPerKg = Math.max(input.fatGPerKg ?? defaultFatGPerKg(input.goal), MIN_FAT_G_PER_KG);

  let proteinG = proteinPerKg * input.weightKg;
  let fatG = fatPerKg * input.weightKg;
  let carbsG = (kcalTarget - proteinG * 4 - fatG * 9) / 4;

  if (carbsG < 0) {
    // Keep fat floor; shrink protein slightly within 1.6–2.2 if needed.
    carbsG = 0;
    const remaining = kcalTarget - fatG * 9;
    proteinG = Math.max(1.6 * input.weightKg, remaining / 4);
    const used = proteinG * 4 + fatG * 9;
    if (used > kcalTarget) {
      fatG = Math.max(MIN_FAT_G_PER_KG * input.weightKg, (kcalTarget - proteinG * 4) / 9);
    }
    carbsG = Math.max(0, (kcalTarget - proteinG * 4 - fatG * 9) / 4);
  }

  proteinG = round0(proteinG);
  fatG = round0(fatG);
  carbsG = round0(carbsG);
  kcalTarget = round0(kcalTarget);

  const modeWhy =
    input.targetMode === "fixed"
      ? `BMR × ${ACTIVITY_MULTIPLIERS[input.activityLevel]} (training already in the multiplier)`
      : "BMR × 1.2 sedentary baseline; workouts and steps earn calories back later";

  return {
    bmr: round0(bmr),
    tdeeBaseline: round0(tdeeBaseline),
    kcalTarget,
    proteinG,
    fatG,
    carbsG,
    belowFloor,
    floorKcal,
    why: {
      bmr: "Mifflin–St Jeor from weight, height, age and sex",
      tdee: modeWhy,
      kcal:
        input.goal === "maintain"
          ? "Matched to your TDEE with no deficit or surplus"
          : `What you burn, adjusted to ${input.goal === "build" ? "gain" : "lose"} ${input.goal === "recomp" ? "slowly" : `${input.paceKgWeek.toFixed(2)} kg a week`}`,
      protein: `${proteinPerKg.toFixed(1)} g per kg bodyweight`,
      fat: `At least ${fatPerKg} g per kg of bodyweight`,
      carbs: "Whatever kcal are left after protein and fat",
    },
  };
}

/** Warn when a manual override sits under the safety floor. */
export function isBelowSafetyFloor(kcal: number, sex: Sex): boolean {
  return kcal < safetyFloorKcal(sex);
}

function formatKcal(value: number): string {
  return Math.round(value).toLocaleString("en-US");
}

/** One-line maintenance vs daily target, for onboarding and Me. */
export function explainDailyTarget(input: {
  tdeeBaseline: number;
  kcalTarget: number;
  goal: Goal;
  paceKgWeek: number;
}): string {
  const maintenance = formatKcal(input.tdeeBaseline);
  const target = formatKcal(input.kcalTarget);
  if (input.goal === "maintain" || input.paceKgWeek === 0) {
    return `Maintenance ${maintenance} kcal, target ${target} kcal to hold weight`;
  }
  const pace = input.paceKgWeek.toFixed(1).replace(/\.0$/, "");
  if (input.goal === "lose" || input.goal === "recomp") {
    return `Maintenance ${maintenance} kcal, target ${target} kcal to lose ${pace} kg a week`;
  }
  return `Maintenance ${maintenance} kcal, target ${target} kcal to gain ${pace} kg a week`;
}
