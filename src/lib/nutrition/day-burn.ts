import { estimateStepsKcal } from "./burn";
import type { TargetMode } from "./targets";

/**
 * Daily "calories out" bookkeeping.
 * Fixed mode: burns are display-only (already in the target).
 * Dynamic mode: steps + workouts earn back at eat_back_pct of the estimate.
 */

export type DayBurnInput = {
  targetMode: TargetMode;
  /** Profile eat_back_pct, usually 50. */
  eatBackPct: number;
  kcalTarget: number;
  foodKcal: number;
  steps: number;
  weightKg: number | null;
  heightCm: number | null;
  /** Sum of est_kcal from finished workouts that day. */
  workoutKcal: number;
};

export type DayBurnResult = {
  stepsKcalEst: number;
  workoutKcalEst: number;
  /** Total estimated expenditure shown as "out". */
  outKcalEst: number;
  /** Extra allowance from activity (0 in fixed mode). */
  earnedKcal: number;
  /** Effective daily budget after earn-back. */
  allowanceKcal: number;
  /** foodKcal consumed. */
  inKcal: number;
  /** Remaining = allowance − food. */
  leftKcal: number;
};

function round0(n: number): number {
  return Math.round(n);
}

export function computeDayBurn(input: DayBurnInput): DayBurnResult {
  const stepsKcalEst =
    input.weightKg != null &&
    input.weightKg > 0 &&
    input.heightCm != null &&
    input.heightCm > 0 &&
    input.steps > 0
      ? estimateStepsKcal({
          steps: input.steps,
          weightKg: input.weightKg,
          heightCm: input.heightCm,
        })
      : 0;

  const workoutKcalEst = Math.max(0, input.workoutKcal);
  const outKcalEst = stepsKcalEst + workoutKcalEst;

  const pct = Math.min(100, Math.max(0, input.eatBackPct)) / 100;
  const earnedKcal =
    input.targetMode === "dynamic" ? outKcalEst * pct : 0;

  const allowanceKcal = input.kcalTarget + earnedKcal;
  const inKcal = Math.max(0, input.foodKcal);
  const leftKcal = allowanceKcal - inKcal;

  return {
    stepsKcalEst: round0(stepsKcalEst),
    workoutKcalEst: round0(workoutKcalEst),
    outKcalEst: round0(outKcalEst),
    earnedKcal: round0(earnedKcal),
    allowanceKcal: round0(allowanceKcal),
    inKcal: round0(inKcal),
    leftKcal: round0(leftKcal),
  };
}
