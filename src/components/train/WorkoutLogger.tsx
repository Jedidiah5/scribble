"use client";

import { BackButton } from "@/components/ui/BackButton";
import { Segmented } from "@/components/ui/Segmented";
import { useCallback, useEffect, useState, useTransition } from "react";

import type { ActiveWorkout } from "@/lib/db/dexie";
import { listExercises } from "@/lib/train/exercises";
import { fetchExerciseProgress } from "@/lib/train/history";
import { finishWorkout } from "@/lib/train/save-workout";
import {
  beatPersonalRecord,
  dominantMuscle,
  sessionBestOneRm,
} from "@/lib/train/finish-celebration";
import {
  addExerciseToSession,
  addSetToExercise,
  clearRestTimer,
  completeSet,
  saveActiveWorkout,
  updateSet,
} from "@/lib/train/session";
import type { MuscleMapGroup } from "@/lib/train/muscle-week";
import type { ExerciseSummary } from "@/lib/train/types";
import { sessionVolumeKg } from "@/lib/train/volume";
import {
  displayWeight,
  storeWeightKg,
  type WeightUnit,
} from "@/lib/nutrition/units";
import {
  readPreferredWeightUnit,
  savePreferredWeightUnit,
} from "@/lib/onboarding/save-units";
import { clearActiveWorkout } from "@/lib/train/session";
import { PaperDialog } from "@/components/ui/PaperDialog";
import type { FigureSex } from "@/lib/train/figure-sex";
import { ExercisePickerRow } from "./ExercisePickerRow";
import { RestTimer } from "./RestTimer";

type Props = {
  initial: ActiveWorkout;
  sex: FigureSex;
  onExit: () => void;
  onOpenExercise?: (exercise: ExerciseSummary) => void;
  onFinished: (summary: {
    volumeKg: number;
    estKcal: number;
    durationHours: number;
    muscle: MuscleMapGroup;
    isPr: boolean;
  }) => void;
};

const UNITS = [
  { id: "kg", label: "kg" },
  { id: "lb", label: "lb" },
] as const;

export function WorkoutLogger({
  initial,
  sex,
  onExit,
  onOpenExercise,
  onFinished,
}: Props) {
  const [workout, setWorkout] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerQuery, setPickerQuery] = useState("");
  const [pickerRows, setPickerRows] = useState<ExerciseSummary[]>([]);
  const [unit, setUnit] = useState<WeightUnit>("kg");
  const [discardOpen, setDiscardOpen] = useState(false);

  const skipRest = useCallback(() => {
    startTransition(async () => {
      const next = await clearRestTimer(workout);
      setWorkout(next);
    });
  }, [workout]);

  useEffect(() => {
    let alive = true;
    readPreferredWeightUnit()
      .then((next) => {
        if (alive) setUnit(next);
      })
      .catch(() => {
        /* keep kg */
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!pickerOpen) return;
    let alive = true;
    listExercises(pickerQuery)
      .then((rows) => {
        if (alive) setPickerRows(rows);
      })
      .catch(() => {
        if (alive) setPickerRows([]);
      });
    return () => {
      alive = false;
    };
  }, [pickerOpen, pickerQuery]);

  const volumeKg = sessionVolumeKg(workout);
  const volume = Math.round(displayWeight(volumeKg, unit));

  const toggleUnit = (next: WeightUnit) => {
    setUnit(next);
    void savePreferredWeightUnit(next);
  };

  const patchSet = (
    exerciseId: string,
    setId: string,
    patch: { weightKg?: number | null; reps?: number | null },
  ) => {
    startTransition(async () => {
      setError(null);
      const next = await updateSet(workout, exerciseId, setId, patch);
      setWorkout(next);
    });
  };

  const markDone = (exerciseId: string, setId: string) => {
    startTransition(async () => {
      setError(null);
      try {
        const next = await completeSet(workout, exerciseId, setId);
        setWorkout(next);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not complete set");
      }
    });
  };

  const addSet = (exerciseId: string) => {
    startTransition(async () => {
      setWorkout(await addSetToExercise(workout, exerciseId));
    });
  };

  const addExercise = (exerciseId: string) => {
    startTransition(async () => {
      setError(null);
      try {
        const next = await addExerciseToSession(workout, exerciseId);
        setWorkout(next);
        setPickerOpen(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not add exercise");
      }
    });
  };

  const finish = () => {
    startTransition(async () => {
      setError(null);
      const library = await listExercises();
      const muscleById = new Map(
        library.map((row) => [row.id, row.muscle_group]),
      );
      const previous = new Map<string, number>();
      for (const exercise of workout.exercises) {
        const progress = await fetchExerciseProgress(exercise.exerciseId, 40);
        const best = progress.points.reduce(
          (top, point) => Math.max(top, point.estOneRmKg),
          0,
        );
        previous.set(exercise.exerciseId, best);
      }
      const result = await finishWorkout(workout);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onFinished({
        volumeKg: result.volumeKg,
        estKcal: result.estKcal,
        durationHours: result.durationHours,
        muscle: dominantMuscle(workout, muscleById),
        isPr: beatPersonalRecord(sessionBestOneRm(workout), previous),
      });
    });
  };

  if (pickerOpen) {
    return (
      <section className="flex flex-1 flex-col gap-4 pb-24">
        <div className="flex items-center gap-2">
          <BackButton onClick={() => setPickerOpen(false)} />
          <h1 className="font-sans text-2xl font-semibold tracking-tight text-ink">Add exercise</h1>
        </div>
        <input
          value={pickerQuery}
          onChange={(e) => setPickerQuery(e.target.value)}
          placeholder="Search…"
          className="field min-h-11 w-full rounded-2xl px-3"
        />
        <ul className="flex flex-col gap-2">
          {pickerRows.length === 0 ? (
            <li className="font-sans text-sm text-muted">
              {pickerQuery.trim()
                ? "No exercises match that search. Try another name."
                : "Loading the exercise library…"}
            </li>
          ) : null}
          {pickerRows.map((ex) => (
            <li key={ex.id}>
              <ExercisePickerRow
                exercise={ex}
                sex={sex}
                onOpen={() => onOpenExercise?.(ex)}
                onAdd={() => addExercise(ex.id)}
              />
            </li>
          ))}
        </ul>
      </section>
    );
  }

  return (
    <section className="flex flex-1 flex-col gap-4 pb-28">
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-muted">
            In progress
          </p>
          <h1 className="mt-1 font-sans text-3xl font-bold tracking-tight tabular-nums text-ink">
            {workout.routineName ?? "Empty workout"}
          </h1>
          <p className="mt-1 font-sans text-sm text-muted">
            Volume {volume} {unit} · started{" "}
            {new Date(workout.startedAt).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </p>
        </div>
        <div className="flex w-full items-center justify-between gap-2">
          <Segmented
            label="Weight unit"
            options={UNITS}
            value={unit}
            onChange={toggleUnit}
            className="w-32"
          />
          <button
            type="button"
            onClick={onExit}
            className="btn-quiet min-h-11 rounded-full px-3 font-sans text-sm font-semibold"
          >
            Minimize
          </button>
        </div>
      </header>

      {error ? <p className="font-sans text-sm text-tomato">{error}</p> : null}

      {workout.exercises.length === 0 ? (
        <p className="font-sans text-sm text-muted">
          No exercises yet. Add one to start logging sets.
        </p>
      ) : null}

      {workout.exercises.map((ex) => (
        <div
          key={ex.exerciseId}
          className="surface rise p-4"
        >
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onOpenExercise?.({
                    id: ex.exerciseId,
                    name: ex.name,
                    muscle_group: null,
                    equipment: null,
                    type: ex.type,
                    owner_id: null,
                  })
                }
                className="min-h-11 text-left font-sans text-xl font-bold tracking-tight text-ink underline-offset-2 hover:underline"
              >
                {ex.name}
              </button>
              <button
                type="button"
                onClick={() =>
                  onOpenExercise?.({
                    id: ex.exerciseId,
                    name: ex.name,
                    muscle_group: null,
                    equipment: null,
                    type: ex.type,
                    owner_id: null,
                  })
                }
                className="btn-quiet min-h-11 rounded-full px-3 font-sans text-xs font-semibold"
              >
                Demo
              </button>
            </div>
            {(ex.lastWeightKg != null || ex.lastReps != null) && (
              <p className="font-sans text-xs text-muted">
                Last{" "}
                {ex.lastWeightKg != null
                  ? `${displayWeight(ex.lastWeightKg, unit)} ${unit}`
                  : "—"}{" "}
                ×{" "}
                {ex.lastReps ?? "—"}
              </p>
            )}
          </div>

          {/* Set table — never rotate (CONTEXT) */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[20rem] border-collapse text-left">
              <thead>
                <tr className="font-sans text-[13px] text-muted">
                  <th className="px-1 py-2">Set</th>
                  <th className="px-1 py-2">{unit}</th>
                  <th className="px-1 py-2">Reps</th>
                  <th className="px-1 py-2"> </th>
                </tr>
              </thead>
              <tbody>
                {ex.sets.map((set) => {
                  const done = !!set.completedAt;
                  return (
                    <tr
                      key={set.id}
                      className={done ? "set-done" : undefined}
                    >
                      <td className="px-1 py-1 font-sans text-sm tabular-nums">
                        {set.isWarmup ? "W" : set.setIndex + 1}
                      </td>
                      <td className="px-1 py-1">
                        <input
                          type="number"
                          inputMode="decimal"
                          step="0.5"
                          disabled={done || pending}
                          aria-label={`${ex.name} set ${set.setIndex + 1} weight`}
                          value={
                            set.weightKg == null
                              ? ""
                              : String(displayWeight(set.weightKg, unit))
                          }
                          onChange={(e) =>
                            patchSet(ex.exerciseId, set.id, {
                              weightKg:
                                e.target.value === ""
                                  ? null
                                  : storeWeightKg(Number(e.target.value), unit),
                            })
                          }
                          className="field min-h-11 w-20 rounded-2xl px-2"
                          placeholder={
                            ex.lastWeightKg != null
                              ? String(displayWeight(ex.lastWeightKg, unit))
                              : unit
                          }
                        />
                      </td>
                      <td className="px-1 py-1">
                        <input
                          type="number"
                          inputMode="numeric"
                          disabled={done || pending}
                          aria-label={`${ex.name} set ${set.setIndex + 1} reps`}
                          value={set.reps ?? ""}
                          onChange={(e) =>
                            patchSet(ex.exerciseId, set.id, {
                              reps:
                                e.target.value === ""
                                  ? null
                                  : Number(e.target.value),
                            })
                          }
                          className="field min-h-11 w-16 rounded-2xl px-2"
                          placeholder={
                            ex.lastReps != null ? String(ex.lastReps) : "reps"
                          }
                        />
                      </td>
                      <td className="px-1 py-1">
                        {done ? (
                          <span className="pop grid size-11 place-items-center text-sm font-semibold text-ink">
                            Done
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={pending}
                            aria-label={`Finish set ${set.setIndex + 1}`}
                            onClick={() => markDone(ex.exerciseId, set.id)}
                            className="size-11 rounded-full bg-ink text-card disabled:opacity-40"
                          >
                            <svg
                              viewBox="0 0 16 16"
                              width="16"
                              height="16"
                              aria-hidden="true"
                              className="mx-auto"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.4"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <path d="m3 8.5 3.2 3.2L13 5" />
                            </svg>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <button
            type="button"
            disabled={pending}
            onClick={() => addSet(ex.exerciseId)}
            className="mt-2 btn-quiet min-h-11 w-full rounded-full px-3 text-sm font-semibold"
          >
            Add set
          </button>
        </div>
      ))}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setPickerOpen(true)}
          className="btn-quiet min-h-11 rounded-full px-3 font-sans text-sm font-semibold"
        >
          Add exercise
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={finish}
          className="min-h-11 rounded-full bg-ink px-3 font-sans text-sm font-semibold text-card disabled:opacity-40"
        >
          {pending ? "Saving…" : "Finish workout"}
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => setDiscardOpen(true)}
          className="btn-quiet min-h-11 rounded-full px-3 font-sans text-sm font-semibold text-tomato"
        >
          Discard workout
        </button>
      </div>

      <PaperDialog
        open={discardOpen}
        title="Discard this workout?"
        confirmLabel="Discard"
        cancelLabel="Keep logging"
        tone="danger"
        pending={pending}
        onCancel={() => setDiscardOpen(false)}
        onConfirm={() => {
          startTransition(async () => {
            await clearActiveWorkout(workout.userId);
            setDiscardOpen(false);
            onExit();
          });
        }}
      >
        <p>This session will be deleted and will not appear in history.</p>
      </PaperDialog>

      <label className="block" htmlFor="wo-notes">
        <span className="font-sans text-sm font-semibold">Notes</span>
        <textarea
          id="wo-notes"
          rows={2}
          value={workout.notes}
          onChange={(e) => {
            const notes = e.target.value;
            setWorkout((w) => ({ ...w, notes }));
            void saveActiveWorkout({ ...workout, notes });
          }}
          className="field mt-1 w-full rounded-2xl px-3 py-2"
        />
      </label>

      <RestTimer restEndsAt={workout.restEndsAt} onClear={skipRest} />
    </section>
  );
}
