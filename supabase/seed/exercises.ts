/**
 * Shared exercise library (owner_id null).
 * CONTEXT does not list Enesi’s exact lifts — this is a solid gym starter set.
 */

export type ExerciseType = "weight_reps" | "bodyweight" | "duration";

export type ExerciseSeed = {
  name: string;
  muscle_group: string;
  equipment: string;
  type: ExerciseType;
};

export const EXERCISE_SEEDS: ExerciseSeed[] = [
  // Chest
  { name: "Barbell Bench Press", muscle_group: "chest", equipment: "barbell", type: "weight_reps" },
  { name: "Incline Dumbbell Press", muscle_group: "chest", equipment: "dumbbell", type: "weight_reps" },
  { name: "Dumbbell Fly", muscle_group: "chest", equipment: "dumbbell", type: "weight_reps" },
  { name: "Cable Crossover", muscle_group: "chest", equipment: "cable", type: "weight_reps" },
  { name: "Push-Up", muscle_group: "chest", equipment: "bodyweight", type: "bodyweight" },
  { name: "Knee Push-Up", muscle_group: "chest", equipment: "bodyweight", type: "bodyweight" },
  { name: "Incline Push-Up", muscle_group: "chest", equipment: "bodyweight", type: "bodyweight" },
  { name: "Wide Push-Up", muscle_group: "chest", equipment: "bodyweight", type: "bodyweight" },
  { name: "Chest Dip", muscle_group: "chest", equipment: "bodyweight", type: "bodyweight" },

  // Back
  { name: "Conventional Deadlift", muscle_group: "back", equipment: "barbell", type: "weight_reps" },
  { name: "Barbell Row", muscle_group: "back", equipment: "barbell", type: "weight_reps" },
  { name: "Lat Pulldown", muscle_group: "back", equipment: "cable", type: "weight_reps" },
  { name: "Seated Cable Row", muscle_group: "back", equipment: "cable", type: "weight_reps" },
  { name: "Pull-Up", muscle_group: "back", equipment: "bodyweight", type: "bodyweight" },
  { name: "Chin-Up", muscle_group: "back", equipment: "bodyweight", type: "bodyweight" },
  { name: "Face Pull", muscle_group: "back", equipment: "cable", type: "weight_reps" },
  { name: "Dumbbell Row", muscle_group: "back", equipment: "dumbbell", type: "weight_reps" },
  { name: "Single-Arm Dumbbell Row", muscle_group: "back", equipment: "dumbbell", type: "weight_reps" },
  { name: "Superman", muscle_group: "back", equipment: "bodyweight", type: "bodyweight" },

  // Shoulders
  { name: "Overhead Press", muscle_group: "shoulders", equipment: "barbell", type: "weight_reps" },
  { name: "Dumbbell Shoulder Press", muscle_group: "shoulders", equipment: "dumbbell", type: "weight_reps" },
  { name: "Lateral Raise", muscle_group: "shoulders", equipment: "dumbbell", type: "weight_reps" },
  { name: "Rear Delt Fly", muscle_group: "shoulders", equipment: "dumbbell", type: "weight_reps" },
  { name: "Arnold Press", muscle_group: "shoulders", equipment: "dumbbell", type: "weight_reps" },

  // Legs
  { name: "Back Squat", muscle_group: "quads", equipment: "barbell", type: "weight_reps" },
  { name: "Front Squat", muscle_group: "quads", equipment: "barbell", type: "weight_reps" },
  { name: "Leg Press", muscle_group: "quads", equipment: "machine", type: "weight_reps" },
  { name: "Walking Lunge", muscle_group: "quads", equipment: "dumbbell", type: "weight_reps" },
  { name: "Goblet Squat", muscle_group: "quads", equipment: "dumbbell", type: "weight_reps" },
  { name: "Bodyweight Squat", muscle_group: "quads", equipment: "bodyweight", type: "bodyweight" },
  { name: "Reverse Lunge", muscle_group: "quads", equipment: "bodyweight", type: "bodyweight" },
  { name: "Romanian Deadlift", muscle_group: "hamstrings", equipment: "barbell", type: "weight_reps" },
  { name: "Dumbbell Stiff-Leg Deadlift", muscle_group: "hamstrings", equipment: "dumbbell", type: "weight_reps" },
  { name: "Leg Curl", muscle_group: "hamstrings", equipment: "machine", type: "weight_reps" },
  { name: "Leg Extension", muscle_group: "quads", equipment: "machine", type: "weight_reps" },
  { name: "Hip Thrust", muscle_group: "glutes", equipment: "barbell", type: "weight_reps" },
  { name: "Glute Bridge", muscle_group: "glutes", equipment: "bodyweight", type: "bodyweight" },
  { name: "Standing Calf Raise", muscle_group: "calves", equipment: "machine", type: "weight_reps" },
  { name: "Seated Calf Raise", muscle_group: "calves", equipment: "machine", type: "weight_reps" },
  { name: "Single-Leg Calf Raise", muscle_group: "calves", equipment: "bodyweight", type: "bodyweight" },
  { name: "Dumbbell Single-Leg Calf Raise", muscle_group: "calves", equipment: "dumbbell", type: "weight_reps" },

  // Arms
  { name: "Barbell Curl", muscle_group: "biceps", equipment: "barbell", type: "weight_reps" },
  { name: "Dumbbell Curl", muscle_group: "biceps", equipment: "dumbbell", type: "weight_reps" },
  { name: "Hammer Curl", muscle_group: "biceps", equipment: "dumbbell", type: "weight_reps" },
  { name: "Tricep Pushdown", muscle_group: "triceps", equipment: "cable", type: "weight_reps" },
  { name: "Overhead Tricep Extension", muscle_group: "triceps", equipment: "dumbbell", type: "weight_reps" },
  { name: "Skull Crusher", muscle_group: "triceps", equipment: "barbell", type: "weight_reps" },
  { name: "Diamond Push-Up", muscle_group: "triceps", equipment: "bodyweight", type: "bodyweight" },

  // Core
  { name: "Plank", muscle_group: "core", equipment: "bodyweight", type: "duration" },
  { name: "Dead Bug", muscle_group: "core", equipment: "bodyweight", type: "bodyweight" },
  { name: "Hanging Knee Raise", muscle_group: "core", equipment: "bodyweight", type: "bodyweight" },
  { name: "Cable Crunch", muscle_group: "core", equipment: "cable", type: "weight_reps" },
  { name: "Ab Wheel Rollout", muscle_group: "core", equipment: "other", type: "bodyweight" },
];
