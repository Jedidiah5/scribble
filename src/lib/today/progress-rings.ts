/** Display goal used when the profile has no steps target. */
export const DEFAULT_STEPS_GOAL = 10_000;

export type DailyRingRatios = {
  calories: number;
  protein: number;
  steps: number;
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

/** Convert a 0–1 ratio into a torus arc in radians, clamped. */
export function ringArcRadians(ratio: number): number {
  if (!Number.isFinite(ratio) || ratio <= 0) return 0;
  return Math.min(1, ratio) * Math.PI * 2;
}

export function dailyRingRatios(input: {
  kcalEaten: number;
  kcalTarget: number;
  proteinEaten: number;
  proteinTarget: number;
  steps: number;
  stepsGoal?: number;
}): DailyRingRatios {
  return {
    calories: clampProgressRatio(input.kcalEaten, input.kcalTarget),
    protein: clampProgressRatio(input.proteinEaten, input.proteinTarget),
    steps: clampProgressRatio(
      input.steps,
      input.stepsGoal ?? DEFAULT_STEPS_GOAL,
    ),
  };
}
