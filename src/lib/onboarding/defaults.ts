import type { OnboardingDraft } from "./schema";

export type DraftState = Partial<OnboardingDraft> & {
  displayName?: string;
  units?: "metric" | "imperial";
};

export const INITIAL_DRAFT: DraftState = {
  units: "metric",
  targetMode: "fixed",
  trainingDays: 3,
  trainingType: "strength",
  experience: "beginner",
  activityLevel: "moderate",
  paceLabel: "steady",
  useFor: "both",
  birthDate: "1996-01-01",
  heightCm: 170,
  weightKg: 70,
  bodyFatPct: null,
  dietaryNotes: "",
};
