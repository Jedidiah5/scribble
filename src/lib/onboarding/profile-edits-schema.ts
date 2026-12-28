import { z } from "zod";

export const profileEditsSchema = z.object({
  displayName: z.string().trim().min(1).max(40),
  goal: z.enum(["lose", "maintain", "build", "recomp"]),
  units: z.enum(["metric", "imperial"]),
  kcalTarget: z.number().int().positive().max(10000),
  proteinG: z.number().int().nonnegative().max(1000),
  carbsG: z.number().int().nonnegative().max(2000),
  fatG: z.number().int().nonnegative().max(1000),
});
