/** Estimated 1RM (Epley): w × (1 + r/30). */

export function estimateOneRm(weightKg: number, reps: number): number {
  if (reps <= 0) return 0;
  if (reps === 1) return weightKg;
  return weightKg * (1 + reps / 30);
}
