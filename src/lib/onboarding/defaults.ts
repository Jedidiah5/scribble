import type { OnboardingDraft } from "./schema";

export type DraftState = Partial<OnboardingDraft> & {
  displayName?: string;
  units?: "metric" | "imperial";
};

export const INITIAL_DRAFT: DraftState = {
  units: "metric",
  targetMode: "fixed",
  trainingDays: 3,
  experience: "beginner",
  activityLevel: "moderate",
  paceLabel: "steady",
  bodyFatPct: null,
  dietaryNotes: "",
};
