export type ExerciseType = "weight_reps" | "bodyweight" | "duration";

export type ExerciseSummary = {
  id: string;
  name: string;
  muscle_group: string | null;
  equipment: string | null;
  type: ExerciseType;
  owner_id: string | null;
};

export type RoutineLine = {
  id: string;
  exercise_id: string;
  position: number;
  target_sets: number | null;
  target_reps: number | null;
  rest_s: number | null;
  exercises: {
    name: string;
    muscle_group: string | null;
    type: ExerciseType;
  } | null;
};

export type RoutineSummary = {
  id: string;
  name: string;
  lines: RoutineLine[];
};

export const MUSCLE_GROUPS = [
  "chest",
  "back",
  "shoulders",
  "quads",
  "hamstrings",
  "glutes",
  "calves",
  "biceps",
  "triceps",
  "core",
  "full_body",
] as const;

export const EQUIPMENT = [
  "barbell",
  "dumbbell",
  "cable",
  "machine",
  "bodyweight",
  "other",
] as const;

export const EXERCISE_TYPES = [
  "weight_reps",
  "bodyweight",
  "duration",
] as const;
