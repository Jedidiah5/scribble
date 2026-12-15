import { z } from "zod";

export const ingestFoodSchema = z.object({
  barcode: z
    .string()
    .trim()
    .regex(/^\d{8,14}$/, "Barcode must be 8–14 digits"),
  name: z.string().trim().min(1).max(200),
  brand: z.string().trim().max(120).nullable().optional(),
  region: z.enum(["NG", "UK", "US", "OTHER"]).default("OTHER"),
  source: z.enum(["off", "usda", "user", "label"]).default("off"),
  source_ref: z.string().trim().min(1).max(120),
  confidence: z.enum(["lab", "recipe", "label", "estimate"]).default("label"),
  kcal_per_100g: z.number().min(0).max(900),
  protein_per_100g: z.number().min(0).max(100),
  carbs_per_100g: z.number().min(0).max(100),
  fat_per_100g: z.number().min(0).max(100),
  fibre_per_100g: z.number().min(0).max(100).default(0),
});

export type IngestFoodInput = z.infer<typeof ingestFoodSchema>;
