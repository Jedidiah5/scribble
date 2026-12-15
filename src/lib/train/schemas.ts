import { z } from "zod";

import { EQUIPMENT, EXERCISE_TYPES, MUSCLE_GROUPS } from "./types";

const muscleGroupSchema = z.enum(
  MUSCLE_GROUPS as unknown as [string, ...string[]],
);
const equipmentSchema = z.enum(
  EQUIPMENT as unknown as [string, ...string[]],
);
const exerciseTypeSchema = z.enum(
  EXERCISE_TYPES as unknown as [string, ...string[]],
);

export const customExerciseSchema = z.object({
  name: z.string().trim().min(1).max(120),
  muscle_group: muscleGroupSchema.nullable().optional(),
  equipment: equipmentSchema.nullable().optional(),
  type: exerciseTypeSchema.default("weight_reps"),
});

export type CustomExerciseInput = z.infer<typeof customExerciseSchema>;
