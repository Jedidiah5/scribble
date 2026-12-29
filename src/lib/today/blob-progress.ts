/** Display goal used when the profile has no steps target. */
export const DEFAULT_STEPS_GOAL = 10_000;

export type DailyProgressRatios = {
  calories: number;
  protein: number;
  steps: number;
};

export type BlobProgressMood = {
  happiness: number;
  fullness: number;
  goalsHit: number;
};

/**
 * Clamp a logged value against a daily target into the 0–1 range.
 * Missing, non-finite, or non-positive targets yield 0.
 */
export function clampProgressRatio(value: number, target: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  if (!Number.isFinite(target) || target <= 0) return 0;
  return Math.min(1, value / target);
}

export function dailyProgressRatios(input: {
  kcalEaten: number;
  kcalTarget: number;
  proteinEaten: number;
  proteinTarget: number;
  steps: number;
  stepsGoal?: number;
}): DailyProgressRatios {
  return {
    calories: clampProgressRatio(input.kcalEaten, input.kcalTarget),
    protein: clampProgressRatio(input.proteinEaten, input.proteinTarget),
    steps: clampProgressRatio(
      input.steps,
      input.stepsGoal ?? DEFAULT_STEPS_GOAL,
    ),
  };
}

/** Average of the three daily goals, used for blob mood and size. */
export function blobProgressMood(
  ratios: DailyProgressRatios,
): BlobProgressMood {
  const happiness = (ratios.calories + ratios.protein + ratios.steps) / 3;
  const goalsHit = [ratios.calories, ratios.protein, ratios.steps].filter(
    (value) => value >= 1,
  ).length;
  return { happiness, fullness: happiness, goalsHit };
}
