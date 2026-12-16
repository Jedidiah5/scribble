/**
 * Training-day macro guidance (display only — profile targets stay the source of truth).
 * On a training day we nudge carbs up so fuel is visible next to the post-workout protein cue.
 */

export type MacroTargets = {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
};

/** Extra carbs suggested on days with a finished workout. */
export const TRAINING_DAY_CARB_BUMP_G = 30;

export function trainingDayMacros(
  base: MacroTargets,
  isTrainingDay: boolean,
): MacroTargets & { isTrainingDay: boolean } {
  if (!isTrainingDay) {
    return { ...base, isTrainingDay: false };
  }
  const carbs = base.carbs + TRAINING_DAY_CARB_BUMP_G;
  const kcal = base.kcal + TRAINING_DAY_CARB_BUMP_G * 4;
  return {
    kcal,
    protein: base.protein,
    carbs,
    fat: base.fat,
    isTrainingDay: true,
  };
}

/** Show a protein nudge when a workout finished and protein is under 60% of target. */
export function proteinNudge(input: {
  isTrainingDay: boolean;
  proteinEaten: number;
  proteinTarget: number;
}): string | null {
  if (!input.isTrainingDay || input.proteinTarget <= 0) return null;
  const ratio = input.proteinEaten / input.proteinTarget;
  if (ratio >= 0.6) return null;
  const left = Math.max(0, Math.round(input.proteinTarget - input.proteinEaten));
  return `Post-workout: ${left}g protein left today. A shake or meat helps recovery.`;
}
