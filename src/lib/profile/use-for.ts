export type UseFor = "food" | "gym" | "both";

/** Someone here only for food never sees Train or workouts. */
export function showsTraining(useFor: string | null | undefined): boolean {
  return useFor !== "food";
}
