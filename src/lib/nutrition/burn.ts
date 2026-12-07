/**
 * Estimated expenditure helpers. Every "calories out" figure is an estimate.
 * Steps: ≈ 0.5 × W × km, km = steps × (height_cm × 0.415) / 1000
 * Workout: (MET − 1) × W × hours; MET ≈ 5 for strength.
 */

export function strideLengthMeters(heightCm: number): number {
  return (heightCm * 0.415) / 100;
}

export function stepsToKm(steps: number, heightCm: number): number {
  return (steps * strideLengthMeters(heightCm)) / 1000;
}

export function estimateStepsKcal(input: {
  steps: number;
  weightKg: number;
  heightCm: number;
}): number {
  const km = stepsToKm(input.steps, input.heightCm);
  return 0.5 * input.weightKg * km;
}

export function estimateWorkoutKcal(input: {
  weightKg: number;
  hours: number;
  met?: number;
}): number {
  const met = input.met ?? 5;
  return (met - 1) * input.weightKg * input.hours;
}
