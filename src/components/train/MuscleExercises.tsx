"use client";

import { useEffect, useState } from "react";

import { listExercises } from "@/lib/train/exercises";
import type { FigureSex } from "@/lib/train/figure-sex";
import {
  libraryMusclesForFilter,
  MUSCLE_EXERCISE_LABELS,
  type MuscleMapGroup,
} from "@/lib/train/muscle-week";
import type { ExerciseSummary } from "@/lib/train/types";
import { ExercisePickerRow } from "./ExercisePickerRow";

type Loaded = { group: MuscleMapGroup; rows: ExerciseSummary[] | null };

/** The exercises for the muscle tapped on the map, shown right under it. */
export function MuscleExercises({
  group,
  sex,
  onOpen,
}: {
  group: MuscleMapGroup;
  sex: FigureSex;
  onOpen: (exercise: ExerciseSummary) => void;
}) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    let alive = true;
    listExercises("", libraryMusclesForFilter(group))
      .then((rows) => {
        if (alive) setLoaded({ group, rows });
      })
      .catch(() => {
        if (alive) setLoaded({ group, rows: null });
      });
    return () => {
      alive = false;
    };
  }, [group]);

  const label = MUSCLE_EXERCISE_LABELS[group].toLowerCase();
  if (loaded?.group !== group) {
    return <p className="mt-3 text-sm text-muted">Loading {label} exercises…</p>;
  }
  if (loaded.rows == null) {
    return (
      <p className="mt-3 text-sm text-tomato">
        Could not load {label} exercises. Check your connection and tap the muscle again.
      </p>
    );
  }
  if (loaded.rows.length === 0) {
    return (
      <p className="mt-3 text-sm text-muted">
        No {label} exercises in the library yet. You can add your own in the Exercises tab.
      </p>
    );
  }
  return (
    <ul key={group} className="rise mt-3 flex flex-col gap-2">
      {loaded.rows.map((exercise) => (
        <li key={exercise.id}>
          <ExercisePickerRow
            exercise={exercise}
            sex={sex}
            onOpen={() => onOpen(exercise)}
          />
        </li>
      ))}
    </ul>
  );
}
