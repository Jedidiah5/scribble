/**
 * Starter Push / Pull / Legs templates.
 * Resolved against shared exercises by name at install time.
 * CONTEXT does not list Enesi’s exact lifts — editable starter.
 */

export type PplLine = {
  exerciseName: string;
  target_sets: number;
  target_reps: number;
  rest_s: number;
};

export type PplRoutineSeed = {
  name: string;
  lines: PplLine[];
};

export const PPL_ROUTINE_SEEDS: PplRoutineSeed[] = [
  {
    name: "Push",
    lines: [
      { exerciseName: "Barbell Bench Press", target_sets: 4, target_reps: 6, rest_s: 180 },
      { exerciseName: "Overhead Press", target_sets: 3, target_reps: 8, rest_s: 150 },
      { exerciseName: "Incline Dumbbell Press", target_sets: 3, target_reps: 10, rest_s: 120 },
      { exerciseName: "Lateral Raise", target_sets: 3, target_reps: 12, rest_s: 90 },
      { exerciseName: "Tricep Pushdown", target_sets: 3, target_reps: 12, rest_s: 90 },
      { exerciseName: "Overhead Tricep Extension", target_sets: 3, target_reps: 12, rest_s: 90 },
    ],
  },
  {
    name: "Pull",
    lines: [
      { exerciseName: "Conventional Deadlift", target_sets: 3, target_reps: 5, rest_s: 180 },
      { exerciseName: "Lat Pulldown", target_sets: 3, target_reps: 10, rest_s: 120 },
      { exerciseName: "Barbell Row", target_sets: 3, target_reps: 8, rest_s: 150 },
      { exerciseName: "Seated Cable Row", target_sets: 3, target_reps: 10, rest_s: 120 },
      { exerciseName: "Face Pull", target_sets: 3, target_reps: 15, rest_s: 90 },
      { exerciseName: "Barbell Curl", target_sets: 3, target_reps: 10, rest_s: 90 },
      { exerciseName: "Hammer Curl", target_sets: 3, target_reps: 12, rest_s: 90 },
    ],
  },
  {
    name: "Legs",
    lines: [
      { exerciseName: "Back Squat", target_sets: 4, target_reps: 6, rest_s: 180 },
      { exerciseName: "Romanian Deadlift", target_sets: 3, target_reps: 8, rest_s: 150 },
      { exerciseName: "Leg Press", target_sets: 3, target_reps: 10, rest_s: 120 },
      { exerciseName: "Walking Lunge", target_sets: 3, target_reps: 10, rest_s: 120 },
      { exerciseName: "Leg Curl", target_sets: 3, target_reps: 12, rest_s: 90 },
      { exerciseName: "Standing Calf Raise", target_sets: 4, target_reps: 12, rest_s: 60 },
      { exerciseName: "Plank", target_sets: 3, target_reps: 45, rest_s: 60 },
    ],
  },
];
