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

  // Gym machines and cables
  { name: "Chest Press Machine", muscle_group: "chest", equipment: "machine", type: "weight_reps" },
  { name: "Incline Chest Press Machine", muscle_group: "chest", equipment: "machine", type: "weight_reps" },
  { name: "Decline Chest Press Machine", muscle_group: "chest", equipment: "machine", type: "weight_reps" },
  { name: "Chest Fly Machine (Pec Deck)", muscle_group: "chest", equipment: "machine", type: "weight_reps" },
  { name: "Smith Machine Bench Press", muscle_group: "chest", equipment: "machine", type: "weight_reps" },
  { name: "Smith Machine Incline Bench Press", muscle_group: "chest", equipment: "machine", type: "weight_reps" },
  { name: "Pulldown Machine", muscle_group: "back", equipment: "machine", type: "weight_reps" },
  { name: "Close-Grip Lat Pulldown", muscle_group: "back", equipment: "cable", type: "weight_reps" },
  { name: "Straight-Arm Pulldown", muscle_group: "back", equipment: "cable", type: "weight_reps" },
  { name: "Seated Row Machine", muscle_group: "back", equipment: "machine", type: "weight_reps" },
  { name: "T-Bar Row Machine", muscle_group: "back", equipment: "machine", type: "weight_reps" },
  { name: "Iso-Lateral Row Machine", muscle_group: "back", equipment: "machine", type: "weight_reps" },
  { name: "High Row Machine", muscle_group: "back", equipment: "machine", type: "weight_reps" },
  { name: "Assisted Pull-Up Machine", muscle_group: "back", equipment: "machine", type: "bodyweight" },
  { name: "Lat Pullover Machine", muscle_group: "back", equipment: "machine", type: "weight_reps" },
  { name: "Back Extension Machine", muscle_group: "back", equipment: "machine", type: "weight_reps" },
  { name: "45-Degree Back Extension", muscle_group: "back", equipment: "machine", type: "bodyweight" },
  { name: "Shoulder Press Machine", muscle_group: "shoulders", equipment: "machine", type: "weight_reps" },
  { name: "Lateral Raise Machine", muscle_group: "shoulders", equipment: "machine", type: "weight_reps" },
  { name: "Rear Delt Machine (Reverse Pec Deck)", muscle_group: "shoulders", equipment: "machine", type: "weight_reps" },
  { name: "Smith Machine Shoulder Press", muscle_group: "shoulders", equipment: "machine", type: "weight_reps" },
  { name: "Cable Lateral Raise", muscle_group: "shoulders", equipment: "cable", type: "weight_reps" },
  { name: "Preacher Curl Machine", muscle_group: "biceps", equipment: "machine", type: "weight_reps" },
  { name: "Cable Curl", muscle_group: "biceps", equipment: "cable", type: "weight_reps" },
  { name: "Tricep Extension Machine", muscle_group: "triceps", equipment: "machine", type: "weight_reps" },
  { name: "Dip Machine", muscle_group: "triceps", equipment: "machine", type: "weight_reps" },
  { name: "Rope Pushdown", muscle_group: "triceps", equipment: "cable", type: "weight_reps" },
  { name: "Hack Squat Machine", muscle_group: "quads", equipment: "machine", type: "weight_reps" },
  { name: "Smith Machine Squat", muscle_group: "quads", equipment: "machine", type: "weight_reps" },
  { name: "Pendulum Squat", muscle_group: "quads", equipment: "machine", type: "weight_reps" },
  { name: "Belt Squat", muscle_group: "quads", equipment: "machine", type: "weight_reps" },
  { name: "Single-Leg Press", muscle_group: "quads", equipment: "machine", type: "weight_reps" },
  { name: "Seated Leg Press", muscle_group: "quads", equipment: "machine", type: "weight_reps" },
  { name: "Seated Leg Curl", muscle_group: "hamstrings", equipment: "machine", type: "weight_reps" },
  { name: "Hip Thrust Machine", muscle_group: "glutes", equipment: "machine", type: "weight_reps" },
  { name: "Glute Kickback Machine", muscle_group: "glutes", equipment: "machine", type: "weight_reps" },
  { name: "Cable Kickback", muscle_group: "glutes", equipment: "cable", type: "weight_reps" },
  { name: "Hip Abduction Machine", muscle_group: "glutes", equipment: "machine", type: "weight_reps" },
  { name: "Hip Adduction Machine", muscle_group: "quads", equipment: "machine", type: "weight_reps" },
  { name: "Calf Press", muscle_group: "calves", equipment: "machine", type: "weight_reps" },
  { name: "Smith Machine Calf Raise", muscle_group: "calves", equipment: "machine", type: "weight_reps" },
  { name: "Ab Crunch Machine", muscle_group: "core", equipment: "machine", type: "weight_reps" },
  { name: "Torso Rotation Machine", muscle_group: "core", equipment: "machine", type: "weight_reps" },
];
