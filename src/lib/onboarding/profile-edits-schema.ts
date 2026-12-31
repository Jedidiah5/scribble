import { z } from "zod";

export const profileEditsSchema = z.object({
  displayName: z.string().trim().min(1).max(40),
  goal: z.enum(["lose", "maintain", "build", "recomp"]),
  useFor: z.enum(["food", "gym", "both"]).optional(),
  units: z.enum(["metric", "imperial"]),
  kcalTarget: z.number().int().positive().max(10000),
  proteinG: z.number().int().nonnegative().max(1000),
  carbsG: z.number().int().nonnegative().max(2000),
  fatG: z.number().int().nonnegative().max(1000),
  sex: z.enum(["male", "female"]).nullable().optional(),
  birthDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
  heightCm: z.number().positive().max(250).nullable().optional(),
  weightKg: z.number().positive().max(400).nullable().optional(),
  activityLevel: z
    .enum(["sedentary", "light", "moderate", "active", "very_active"])
    .nullable()
    .optional(),
  paceKgWeek: z.number().min(0).max(2).nullable().optional(),
});
