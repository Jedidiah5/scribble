import { z } from "zod";

export const onboardingDraftSchema = z.object({
  displayName: z.string().trim().min(1).max(40),
  units: z.enum(["metric", "imperial"]),
  sex: z.enum(["male", "female"]),
  birthDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD"),
  heightCm: z.number().positive().max(250),
  weightKg: z.number().positive().max(400),
  goal: z.enum(["lose", "maintain", "build", "recomp"]),
  useFor: z.enum(["food", "gym", "both"]),
  goalWeightKg: z.number().positive().max(400).nullable(),
  paceLabel: z.enum(["gentle", "steady", "fast"]).nullable(),
  activityLevel: z.enum([
    "sedentary",
    "light",
    "moderate",
    "active",
    "very_active",
  ]),
  trainingDays: z.number().int().min(0).max(7),
  trainingType: z.enum(["strength", "cardio", "mixed", "none"]).optional(),
  experience: z.enum(["beginner", "intermediate", "advanced"]),
  targetMode: z.enum(["fixed", "dynamic"]),
  bodyFatPct: z.number().min(3).max(60).nullable().optional(),
  dietaryNotes: z.string().max(200).optional(),
  kcalTarget: z.number().int().positive(),
  proteinG: z.number().int().nonnegative(),
  carbsG: z.number().int().nonnegative(),
  fatG: z.number().int().nonnegative(),
});

export type OnboardingDraft = z.infer<typeof onboardingDraftSchema>;

export type OnboardingStep =
  | 1
  | 2
  | 3
  | 4
  | 5
  | 6
  | 7
  | 8
  | 9
  | 10;

export const TOTAL_STEPS = 10;
