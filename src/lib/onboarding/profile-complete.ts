/** Onboarding is complete once calorie targets are saved. */
export function isProfileOnboarded(profile: {
  kcal_target: number | null;
} | null): boolean {
  return profile != null && profile.kcal_target != null;
}
