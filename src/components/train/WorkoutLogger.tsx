"use client";

import { BackButton } from "@/components/ui/BackButton";
import { CountUp } from "@/components/ui/CountUp";
import { Segmented } from "@/components/ui/Segmented";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react";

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
  hydratePreviousSets,
  moveExerciseInSession,
  removeExerciseFromSession,
  replaceExerciseInSession,
  saveActiveWorkout,
  setExerciseRestSeconds,
  setRestSeconds,
  updateExerciseNotes,
} from "@/lib/train/session";
import type { MuscleMapGroup } from "@/lib/train/muscle-week";
import type { ExerciseSummary } from "@/lib/train/types";
import { completedSetCount, sessionVolumeKg } from "@/lib/train/volume";
import { formatRestLabel, formatWorkoutDuration, REST_PRESETS_S } from "@/lib/train/logger-format";
import { workedMusclesForExercises } from "@/lib/train/worked-muscles";
import {
  displayWeight,
  type WeightUnit,
} from "@/lib/nutrition/units";
import {
  readPreferredWeightUnit,
  savePreferredWeightUnit,
} from "@/lib/onboarding/save-units";
import { clearActiveWorkout } from "@/lib/train/session";
import { PaperDialog } from "@/components/ui/PaperDialog";
import type { FigureSex } from "@/lib/train/figure-sex";
import { tapHaptic } from "@/lib/ui/haptics";
import { ExercisePickerRow } from "./ExercisePickerRow";
import { RestTimer } from "./RestTimer";
import { WorkoutBodyThumb } from "./WorkoutBodyThumb";
import { WorkoutExerciseBlock } from "./WorkoutExerciseBlock";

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
  const [replaceId, setReplaceId] = useState<string | null>(null);
  const [pickerQuery, setPickerQuery] = useState("");
  const [pickerRows, setPickerRows] = useState<ExerciseSummary[]>([]);
  const [unit, setUnit] = useState<WeightUnit>("kg");
  const [discardOpen, setDiscardOpen] = useState(false);
  const [menuExerciseId, setMenuExerciseId] = useState<string | null>(null);
  const [removeExerciseId, setRemoveExerciseId] = useState<string | null>(null);
  const [restExerciseId, setRestExerciseId] = useState<string | null>(null);
  const [noteExerciseId, setNoteExerciseId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const workoutRef = useRef(workout);
  const persistChain = useRef(Promise.resolve());

  useEffect(() => {
    workoutRef.current = workout;
  }, [workout]);

  const skipRest = useCallback(() => {
    startTransition(async () => {
      const next = await clearRestTimer(workout);
      setWorkout(next);
    });
  }, [workout]);

  useEffect(() => {
    document.body.dataset.workoutLogger = "true";
    return () => {
      delete document.body.dataset.workoutLogger;
    };
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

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
    let alive = true;
    hydratePreviousSets(initial)
      .then((next) => {
        if (!alive) return;
        setWorkout((current) => ({
          ...current,
          exercises: current.exercises.map((exercise) => {
            const filled = next.exercises.find(
              (row) => row.exerciseId === exercise.exerciseId,
            );
            if (!filled) return exercise;
            return {
              ...exercise,
              previousSets: filled.previousSets,
              lastWeightKg: filled.lastWeightKg,
              lastReps: filled.lastReps,
              notes: exercise.notes ?? filled.notes,
            };
          }),
        }));
      })
      .catch(() => {
        /* keep the in-memory session */
      });
    return () => {
      alive = false;
    };
  }, [initial]);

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
  const setsDone = completedSetCount(workout);
  const duration = formatWorkoutDuration(
    now - new Date(workout.startedAt).getTime(),
  );
  const worked = useMemo(
    () =>
      workedMusclesForExercises(
        workout.exercises.map((exercise) => ({ name: exercise.name })),
      ),
    [workout.exercises],
  );
  const menuExercise =
    workout.exercises.find((ex) => ex.exerciseId === menuExerciseId) ?? null;
  const restExercise =
    workout.exercises.find((ex) => ex.exerciseId === restExerciseId) ?? null;

  const toggleUnit = (next: WeightUnit) => {
    setUnit(next);
    void savePreferredWeightUnit(next);
  };

  const patchSet = (
    exerciseId: string,
    setId: string,
    patch: { weightKg?: number | null; reps?: number | null },
  ) => {
    setError(null);
    setWorkout((current) => {
      const next: ActiveWorkout = {
        ...current,
        exercises: current.exercises.map((exercise) => {
          if (exercise.exerciseId !== exerciseId) return exercise;
          return {
            ...exercise,
            sets: exercise.sets.map((set) =>
              set.id === setId ? { ...set, ...patch } : set,
            ),
          };
        }),
      };
      workoutRef.current = next;
      persistChain.current = persistChain.current
        .then(() => saveActiveWorkout(workoutRef.current))
        .then(() => undefined)
        .catch(() => {
          setError("Could not save that set");
        });
      return next;
    });
  };

  const markDone = (exerciseId: string, setId: string) => {
    startTransition(async () => {
      setError(null);
      try {
        const next = await completeSet(workoutRef.current, exerciseId, setId);
        workoutRef.current = next;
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
        const next = replaceId
          ? await replaceExerciseInSession(workout, replaceId, exerciseId)
          : await addExerciseToSession(workout, exerciseId);
        setWorkout(next);
        setPickerOpen(false);
        setReplaceId(null);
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

  const startHeaderRest = () => {
    tapHaptic(10);
    if (workout.restEndsAt) {
      skipRest();
      return;
    }
    const seconds =
      workout.exercises.find((ex) => ex.restS && ex.restS > 0)?.restS ?? 120;
    startTransition(async () => {
      setWorkout(await setRestSeconds(workout, seconds));
    });
  };

  if (pickerOpen) {
    return (
      <section className="flex flex-1 flex-col gap-4 pb-24">
        <div className="flex items-center gap-2">
          <BackButton
            onClick={() => {
              setPickerOpen(false);
              setReplaceId(null);
            }}
          />
          <h1 className="font-sans text-2xl font-semibold tracking-tight text-ink">
            {replaceId ? "Replace exercise" : "Add exercise"}
          </h1>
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
                addLabel={replaceId ? "Replace" : "Add"}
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
    <section className="-mx-4 flex flex-1 flex-col pb-28">
      <header className="sticky top-0 z-20 bg-paper/95 px-3 pb-2 pt-[max(0.25rem,env(safe-area-inset-top))] backdrop-blur-md">
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Minimise workout"
            onClick={onExit}
            className="grid size-11 shrink-0 place-items-center rounded-full text-ink"
          >
            <svg
              viewBox="0 0 20 12"
              width="18"
              height="11"
              aria-hidden="true"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M2.5 2.5 10 9.5l7.5-7" />
            </svg>
          </button>
          <h1 className="min-w-0 flex-1 truncate text-[17px] font-semibold tracking-tight text-ink">
            Log Workout
          </h1>
          <button
            type="button"
            aria-label={workout.restEndsAt ? "Skip rest timer" : "Start rest timer"}
            onClick={startHeaderRest}
            className="grid size-11 shrink-0 place-items-center rounded-full text-ink"
          >
            <svg
              viewBox="0 0 24 24"
              width="22"
              height="22"
              aria-hidden="true"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
            >
              <circle cx="12" cy="13" r="7.2" />
              <path d="M12 9.5V13l2.4 1.5" strokeLinecap="round" />
              <path d="M9 3.8h6" strokeLinecap="round" />
            </svg>
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              tapHaptic(14);
              finish();
            }}
            className="min-h-11 rounded-full bg-ink px-4 text-sm font-semibold text-card disabled:opacity-40"
          >
            {pending ? "Saving…" : "Finish"}
          </button>
        </div>
      </header>

      <div className="flex items-end justify-between gap-3 border-b border-line px-4 py-3">
        <div className="grid flex-1 grid-cols-3 gap-2">
          <div>
            <p className="text-[11px] font-semibold text-muted">Duration</p>
            <p className="text-[17px] font-semibold tabular-nums text-ink">
              {duration}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-semibold text-muted">Volume</p>
            <p className="text-[17px] font-semibold tabular-nums text-ink">
              <CountUp value={volume} /> {unit}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-semibold text-muted">Sets</p>
            <p className="text-[17px] font-semibold tabular-nums text-ink">
              <CountUp value={setsDone} />
            </p>
          </div>
        </div>
        <WorkoutBodyThumb sex={sex} worked={worked} />
      </div>

      <div className="flex items-center justify-between gap-2 px-4 py-2">
        <Segmented
          label="Weight unit"
          options={UNITS}
          value={unit}
          onChange={toggleUnit}
          className="w-32"
        />
        {workout.routineName ? (
          <p className="truncate text-sm text-muted">{workout.routineName}</p>
        ) : null}
      </div>

      {error ? (
        <p className="px-4 font-sans text-sm text-tomato">{error}</p>
      ) : null}

      {workout.exercises.length === 0 ? (
        <p className="px-4 py-6 font-sans text-sm text-muted">
          No exercises yet. Add one to start logging sets.
        </p>
      ) : null}

      {workout.exercises.map((ex) => (
        <WorkoutExerciseBlock
          key={ex.exerciseId}
          exercise={ex}
          sex={sex}
          unit={unit}
          pending={pending}
          onOpen={(exercise) => onOpenExercise?.(exercise)}
          onRest={() => setRestExerciseId(ex.exerciseId)}
          onNote={() => {
            setNoteDraft(ex.notes ?? "");
            setNoteExerciseId(ex.exerciseId);
          }}
          onMenu={() => setMenuExerciseId(ex.exerciseId)}
          onPatchSet={(setId, patch) => patchSet(ex.exerciseId, setId, patch)}
          onComplete={(setId) => markDone(ex.exerciseId, setId)}
          onAddSet={() => addSet(ex.exerciseId)}
        />
      ))}

      <div className="flex flex-col gap-2 px-4 py-4">
        <button
          type="button"
          onClick={() => {
            setReplaceId(null);
            setPickerOpen(true);
          }}
          className="btn-quiet min-h-11 w-full rounded-full px-3 font-sans text-sm font-semibold"
        >
          Add exercise
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => setDiscardOpen(true)}
          className="btn-quiet min-h-11 w-full rounded-full px-3 font-sans text-sm font-semibold text-tomato"
        >
          Discard workout
        </button>
      </div>

      <label className="block px-4 pb-4" htmlFor="wo-notes">
        <span className="font-sans text-sm font-semibold">Workout notes</span>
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

      <PaperDialog
        open={menuExercise != null}
        title={menuExercise?.name ?? "Exercise"}
        cancelLabel="Close"
        onCancel={() => setMenuExerciseId(null)}
      >
        <div className="flex flex-col gap-2">
          <button
            type="button"
            disabled={
              !menuExercise ||
              workout.exercises[0]?.exerciseId === menuExercise.exerciseId
            }
            onClick={() => {
              if (!menuExercise) return;
              startTransition(async () => {
                setWorkout(
                  await moveExerciseInSession(
                    workout,
                    menuExercise.exerciseId,
                    -1,
                  ),
                );
                setMenuExerciseId(null);
              });
            }}
            className="btn-quiet min-h-11 rounded-full px-3 text-sm font-semibold disabled:opacity-40"
          >
            Move up
          </button>
          <button
            type="button"
            disabled={
              !menuExercise ||
              workout.exercises[workout.exercises.length - 1]?.exerciseId ===
                menuExercise.exerciseId
            }
            onClick={() => {
              if (!menuExercise) return;
              startTransition(async () => {
                setWorkout(
                  await moveExerciseInSession(
                    workout,
                    menuExercise.exerciseId,
                    1,
                  ),
                );
                setMenuExerciseId(null);
              });
            }}
            className="btn-quiet min-h-11 rounded-full px-3 text-sm font-semibold disabled:opacity-40"
          >
            Move down
          </button>
          <button
            type="button"
            onClick={() => {
              if (!menuExercise) return;
              setReplaceId(menuExercise.exerciseId);
              setMenuExerciseId(null);
              setPickerQuery("");
              setPickerOpen(true);
            }}
            className="btn-quiet min-h-11 rounded-full px-3 text-sm font-semibold"
          >
            Replace exercise
          </button>
          <button
            type="button"
            onClick={() => {
              if (!menuExercise) return;
              setRemoveExerciseId(menuExercise.exerciseId);
              setMenuExerciseId(null);
            }}
            className="btn-quiet min-h-11 rounded-full px-3 text-sm font-semibold text-tomato"
          >
            Remove exercise
          </button>
        </div>
      </PaperDialog>

      <PaperDialog
        open={removeExerciseId != null}
        title="Remove this exercise?"
        confirmLabel="Remove"
        cancelLabel="Keep"
        tone="danger"
        pending={pending}
        onCancel={() => setRemoveExerciseId(null)}
        onConfirm={() => {
          if (!removeExerciseId) return;
          startTransition(async () => {
            setWorkout(
              await removeExerciseFromSession(workout, removeExerciseId),
            );
            setRemoveExerciseId(null);
          });
        }}
      >
        <p>Logged sets for this exercise will be dropped from the session.</p>
      </PaperDialog>

      <PaperDialog
        open={restExercise != null}
        title={restExercise ? formatRestLabel(restExercise.restS) : "Rest"}
        cancelLabel="Done"
        onCancel={() => setRestExerciseId(null)}
      >
        <div className="grid grid-cols-3 gap-2">
          {REST_PRESETS_S.map((seconds) => (
            <button
              key={seconds}
              type="button"
              onClick={() => {
                if (!restExercise) return;
                startTransition(async () => {
                  setWorkout(
                    await setExerciseRestSeconds(
                      workout,
                      restExercise.exerciseId,
                      seconds,
                    ),
                  );
                });
              }}
              className={`min-h-11 rounded-full px-2 text-sm font-semibold ${
                (restExercise?.restS ?? 0) === seconds
                  ? "bg-ink text-card"
                  : "btn-quiet"
              }`}
            >
              {seconds === 0 ? "OFF" : formatRestLabel(seconds).replace("Rest: ", "")}
            </button>
          ))}
        </div>
      </PaperDialog>

      <PaperDialog
        open={noteExerciseId != null}
        title="Exercise note"
        confirmLabel="Save"
        cancelLabel="Cancel"
        pending={pending}
        onCancel={() => setNoteExerciseId(null)}
        onConfirm={() => {
          if (!noteExerciseId) return;
          startTransition(async () => {
            setWorkout(
              await updateExerciseNotes(workout, noteExerciseId, noteDraft),
            );
            setNoteExerciseId(null);
          });
        }}
      >
        <textarea
          value={noteDraft}
          onChange={(e) => setNoteDraft(e.target.value)}
          rows={3}
          aria-label="Exercise note"
          placeholder="How did this lift feel?"
          className="mt-1 w-full rounded-2xl border border-line bg-card px-3 py-2 text-base text-ink"
        />
      </PaperDialog>

      <RestTimer restEndsAt={workout.restEndsAt} onClear={skipRest} />
    </section>
  );
}
