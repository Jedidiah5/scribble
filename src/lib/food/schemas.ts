import { z } from "zod";

export const mealSchema = z.enum(["breakfast", "lunch", "dinner", "snack"]);

export const manualFoodSchema = z.object({
  name: z.string().trim().min(1).max(120),
  brand: z.string().trim().max(80).optional().nullable(),
  kcalPer100g: z.number().min(0).max(900),
  proteinPer100g: z.number().min(0).max(100),
  carbsPer100g: z.number().min(0).max(100),
  fatPer100g: z.number().min(0).max(100),
  fibrePer100g: z.number().min(0).max(100).optional().default(0),
});

export const oilLevelSchema = z.enum(["light", "normal", "heavy"]);

export const foodLogInputSchema = z.object({
  id: z.string().uuid().optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  meal: mealSchema,
  foodId: z.string().uuid(),
  grams: z.number().positive().max(5000),
  portionLabel: z.string().trim().max(80).optional().nullable(),
  /** Adjust recipe oil before copying macros at log time. */
  oilLevel: oilLevelSchema.optional(),
});

export type ManualFoodInput = z.infer<typeof manualFoodSchema>;
export type FoodLogInput = z.infer<typeof foodLogInputSchema>;
