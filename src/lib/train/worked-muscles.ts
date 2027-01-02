import { demoForExercise } from "./exercise-demos";
import {
  toMuscleMapGroup,
  type MuscleMapGroup,
} from "./muscle-week";

const DEMO_MUSCLE_TO_GROUP: Record<string, MuscleMapGroup> = {
  chest: "chest",
  lats: "back",
  "upper back": "back",
  "lower back": "back",
  traps: "back",
  "rear delts": "shoulders",
  "front delts": "shoulders",
  "side delts": "shoulders",
  biceps: "biceps",
  triceps: "triceps",
  forearms: "forearms",
  core: "core",
  obliques: "core",
  abductors: "glutes",
  quads: "quads",
  adductors: "quads",
  hamstrings: "hamstrings",
  glutes: "glutes",
  calves: "calves",
};

export function muscleGroupFromDemoName(name: string): MuscleMapGroup | null {
  return DEMO_MUSCLE_TO_GROUP[name.trim().toLowerCase()] ?? toMuscleMapGroup(name);
}

/** Muscles worked by the exercises currently in the session. */
export function workedMusclesForExercises(
  exercises: { name: string; muscleGroup?: string | null }[],
): Set<MuscleMapGroup> {
  const worked = new Set<MuscleMapGroup>();
  for (const exercise of exercises) {
    const demo = demoForExercise(exercise.name);
    if (demo) {
      for (const muscle of demo.muscles) {
        const group = muscleGroupFromDemoName(muscle.name);
        if (group) worked.add(group);
      }
    }
    const fallback = toMuscleMapGroup(exercise.muscleGroup);
    if (fallback) worked.add(fallback);
  }
  return worked;
}
