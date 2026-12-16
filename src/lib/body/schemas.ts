import { z } from "zod";

import { MEASUREMENT_KINDS } from "./types";

const kindSchema = z.enum(
  MEASUREMENT_KINDS as unknown as [string, ...string[]],
);

export const bodyMeasurementInputSchema = z.object({
  id: z.string().uuid().optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  kind: kindSchema,
  value: z.number().positive().max(1000),
});

export type BodyMeasurementInput = z.infer<typeof bodyMeasurementInputSchema>;

export const dailyStepsInputSchema = z.object({
  id: z.string().uuid().optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  steps: z.number().int().min(0).max(200_000),
  source: z.string().trim().max(40).optional().nullable(),
});

export type DailyStepsInput = z.infer<typeof dailyStepsInputSchema>;
