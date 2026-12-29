"use client";

import { useDeferredValue, useEffect, useState, useTransition } from "react";

import type { ActiveWorkout } from "@/lib/db/dexie";
import { listExercises } from "@/lib/train/exercises";
import { installStarterPpl, listRoutines } from "@/lib/train/routines";
import {
  getActiveWorkout,
  startEmptyWorkout,
  startRoutineWorkout,
} from "@/lib/train/session";
import {
  libraryMusclesForFilter,
  type MuscleMapGroup,
} from "@/lib/train/muscle-week";
import type { ExerciseSummary, RoutineSummary } from "@/lib/train/types";
import type { MuscleMapGroup as FinishMuscle } from "@/lib/train/muscle-week";
import { CustomExerciseForm } from "./CustomExerciseForm";
import { ExerciseCharts } from "./ExerciseCharts";
import { ExerciseDetail } from "./ExerciseDetail";
import { TrainMuscleMap } from "./TrainMuscleMap";
import { WorkoutFinishCelebration } from "./WorkoutFinishCelebration";
import { WorkoutHistory } from "./WorkoutHistory";
import { WorkoutLogger } from "./WorkoutLogger";

type Mode =
  | "home"
  | "library"
  | "custom"
  | "session"
  | "history"
  | "charts"
  | "detail"
  | "celebrate";

export function TrainHome({
  userId,
  autoStart = false,
}: {
  userId: string;
  autoStart?: boolean;
}) {
  const [mode, setMode] = useState<Mode>("home");
  const [session, setSession] = useState<ActiveWorkout | null>(null);
  const [routines, setRoutines] = useState<RoutineSummary[]>([]);
  const [exercises, setExercises] = useState<ExerciseSummary[]>([]);
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query);
  const [muscleFilter, setMuscleFilter] = useState<MuscleMapGroup | null>(null);
  const [mapRefresh, setMapRefresh] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<string | null>(null);
  const [detail, setDetail] = useState<ExerciseSummary | null>(null);
  const [detailBack, setDetailBack] = useState<Mode>("library");
  const [celebration, setCelebration] = useState<{
    muscle: FinishMuscle;
    isPr: boolean;
    summary: string;
  } | null>(null);
  const [pending, startTransition] = useTransition();

  const reloadRoutines = async () => {
    try {
      setRoutines(await listRoutines());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load routines");
    }
  };

  useEffect(() => {
    let alive = true;
    listRoutines()
      .then((rows) => {
        if (alive) setRoutines(rows);
      })
      .catch((err) => {
        if (alive) {
          setError(
            err instanceof Error ? err.message : "Could not load routines",
          );
        }
      });
    getActiveWorkout(userId)
      .then(async (active) => {
        if (!alive) return;
        if (active) {
          setSession(active);
          setMode("session");
          return;
        }
        if (!autoStart) return;
        const started = await startEmptyWorkout(userId);
        if (!alive) return;
        setSession(started);
        setMode("session");
      })
      .catch(() => {
        /* IndexedDB unavailable */
      });
    return () => {
      alive = false;
    };
  }, [userId, autoStart]);

  useEffect(() => {
    if (mode !== "library") return;
    let alive = true;
    const t = setTimeout(() => {
      listExercises(
        deferred,
        muscleFilter ? libraryMusclesForFilter(muscleFilter) : undefined,
      )
        .then((rows) => {
          if (alive) setExercises(rows);
        })
        .catch((err) => {
          if (alive) {
            setError(
              err instanceof Error ? err.message : "Could not load exercises",
            );
          }
        });
    }, deferred.trim() ? 200 : 0);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [mode, deferred, muscleFilter]);

  const addPpl = () => {
    startTransition(async () => {
      setError(null);
      const result = await installStarterPpl();
      if (!result.ok) {
        setError(result.error);
        return;
      }
      if (result.created === 0) {
        setError("Push / Pull / Legs already installed.");
      }
      await reloadRoutines();
    });
  };

  const beginEmpty = () => {
    startTransition(async () => {
      setError(null);
      setSummary(null);
      const w = await startEmptyWorkout(userId);
      setSession(w);
      setMode("session");
    });
  };

  const beginRoutine = (routine: RoutineSummary) => {
    startTransition(async () => {
      setError(null);
      setSummary(null);
      try {
        const w = await startRoutineWorkout(userId, routine);
        setSession(w);
        setMode("session");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not start routine");
      }
    });
  };

  if (mode === "session" && session) {
    return (
      <WorkoutLogger
        key={session.id}
        initial={session}
        onExit={() => {
          void getActiveWorkout(userId).then((active) => {
            setSession(active);
            setMode("home");
          });
        }}
        muscleFilter={muscleFilter}
        onOpenExercise={(exercise) => {
          setDetail(exercise);
          setDetailBack("session");
          setMode("detail");
        }}
        onFinished={({ volumeKg, estKcal, durationHours, muscle, isPr }) => {
          setSession(null);
          setMapRefresh((n) => n + 1);
          const text = `Finished · ${volumeKg} kg volume · ~${estKcal} kcal · ${Math.round(durationHours * 60)} min`;
          setSummary(text);
          setCelebration({ muscle, isPr, summary: text });
          setMode("celebrate");
          void reloadRoutines();
        }}
      />
    );
  }

  if (mode === "celebrate" && celebration) {
    return (
      <WorkoutFinishCelebration
        muscle={celebration.muscle}
        isPr={celebration.isPr}
        summary={celebration.summary}
        onDone={() => {
          setCelebration(null);
          setMode("home");
        }}
      />
    );
  }

  if (mode === "detail" && detail) {
    return (
      <ExerciseDetail
        exercise={detail}
        onBack={() => {
          setDetail(null);
          setMode(detailBack === "session" && session ? "session" : "library");
        }}
      />
    );
  }

  if (mode === "history") {
    return (
      <WorkoutHistory
        onBack={() => setMode("home")}
        onOpenCharts={() => setMode("charts")}
      />
    );
  }

  if (mode === "charts") {
    return <ExerciseCharts onBack={() => setMode("history")} />;
  }

  if (mode === "custom") {
    return (
      <section className="flex flex-1 flex-col gap-4">
        <button
          type="button"
          onClick={() => setMode("library")}
          className="min-h-11 w-fit rounded-2xl border border-black/[0.08] bg-card px-3 font-sans text-sm font-semibold"
        >
          Back
        </button>
        <CustomExerciseForm
          onCancel={() => setMode("library")}
          onSaved={() => {
            setMode("library");
            setQuery("");
          }}
        />
      </section>
    );
  }

  if (mode === "library") {
    return (
      <section className="flex flex-1 flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setMode("home")}
            className="min-h-11 rounded-2xl border border-black/[0.08] bg-card px-3 font-sans text-sm font-semibold"
          >
            Back
          </button>
          <h1 className="font-sans text-2xl font-semibold tracking-tight text-ink">Exercises</h1>
        </div>

        <label className="block" htmlFor="ex-search">
          <span className="sr-only">Search exercises</span>
          <input
            id="ex-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Bench, squat, curl…"
            className="min-h-11 w-full rounded-2xl border border-black/[0.08] bg-card px-3"
            autoComplete="off"
          />
        </label>

        {muscleFilter ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-fill px-3 py-2">
            <p className="font-sans text-sm font-semibold text-ink">
              Showing {muscleFilter.replace("_", " ")} exercises
            </p>
            <button
              type="button"
              onClick={() => setMuscleFilter(null)}
              className="min-h-11 rounded-full border border-black/[0.08] bg-card px-3 font-sans text-sm font-semibold"
            >
              Clear filter
            </button>
          </div>
        ) : null}

        <button
          type="button"
          onClick={() => setMode("custom")}
          className="min-h-11 rounded-2xl border border-dashed border-ink bg-card px-3 text-left font-sans text-sm font-semibold"
        >
          + Create custom exercise
        </button>

        {error ? <p className="font-sans text-sm text-tomato">{error}</p> : null}

        <ul className="flex max-h-[28rem] flex-col gap-2 overflow-y-auto">
          {exercises.map((ex) => (
            <li key={ex.id}>
              <button
                type="button"
                onClick={() => {
                  setDetail(ex);
                  setDetailBack("library");
                  setMode("detail");
                }}
                className="min-h-11 w-full rounded-2xl border border-black/[0.08] bg-card px-3 py-2 text-left shadow-[0_4px_16px_rgba(0,0,0,0.04)]"
              >
                <p className="font-sans text-sm font-semibold text-ink">{ex.name}</p>
                <p className="font-sans text-xs text-muted">
                  {[ex.muscle_group, ex.equipment, ex.type]
                    .filter(Boolean)
                    .join(" · ")}
                  {ex.owner_id ? " · yours" : ""}
                </p>
              </button>
            </li>
          ))}
          {exercises.length === 0 ? (
            <li className="font-sans text-sm text-muted">
              {query.trim()
                ? "No exercises match that search. Try another name, or create a custom one."
                : "Loading the exercise library…"}
            </li>
          ) : null}
        </ul>
      </section>
    );
  }

  return (
    <section className="flex flex-1 flex-col gap-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-sans text-sm font-semibold uppercase tracking-widest text-muted">
            Train
          </p>
          <h1 className="mt-1 font-sans text-4xl font-semibold tracking-tight text-ink">Workouts</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setMode("history")}
            className="min-h-11 rounded-2xl border border-black/[0.08] bg-card px-3 font-sans text-sm font-semibold"
          >
            History
          </button>
          <button
            type="button"
            onClick={() => setMode("library")}
            className="min-h-11 rounded-2xl border border-black/[0.08] bg-card px-3 font-sans text-sm font-semibold"
          >
            Library
          </button>
        </div>
      </header>

      {summary ? (
        <p className="rounded-2xl border border-black/[0.08] bg-fill px-3 py-2 font-sans text-sm font-semibold">
          {summary}
        </p>
      ) : null}
      {error ? <p className="font-sans text-sm text-tomato">{error}</p> : null}

      <TrainMuscleMap
        selected={muscleFilter}
        refreshKey={mapRefresh}
        onSelect={(group) => {
          setMuscleFilter(group);
          if (group) setMode("library");
        }}
      />

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={beginEmpty}
          className="min-h-11 rounded-2xl border border-black/[0.08] bg-ink px-3 font-sans text-sm font-semibold text-card disabled:opacity-40"
        >
          Start empty workout
        </button>
        {session ? (
          <button
            type="button"
            onClick={() => {
              startTransition(async () => {
                const active = await getActiveWorkout(userId);
                if (active) {
                  setSession(active);
                  setMode("session");
                } else {
                  setSession(null);
                }
              });
            }}
            className="min-h-11 rounded-full border border-black/[0.08] bg-card px-3 font-sans text-sm font-semibold text-ink"
          >
            Resume session
          </button>
        ) : null}
      </div>

      <div className="rounded-2xl border border-black/[0.08] bg-fill p-4 shadow-[0_8px_30px_rgba(0,0,0,0.06)]">
        <h2 className="font-sans text-2xl font-semibold tracking-tight text-ink">Routines</h2>
        <p className="mt-1 font-sans text-sm text-muted">
          Install starter PPL, then start a day from the list.
        </p>
        <button
          type="button"
          disabled={pending}
          onClick={addPpl}
          className="mt-3 min-h-11 rounded-2xl border border-black/[0.08] bg-card px-3 font-sans text-sm font-semibold disabled:opacity-40"
        >
          {pending ? "Working…" : "Install starter PPL"}
        </button>
      </div>

      {routines.length === 0 ? (
        <p className="font-sans text-sm text-muted">
          No routines yet. Install starter PPL or start empty.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {routines.map((routine) => (
            <li
              key={routine.id}
              className="rounded-2xl border border-black/[0.08] bg-card p-4 shadow-[0_4px_16px_rgba(0,0,0,0.04)]"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h3 className="font-sans text-2xl font-semibold tracking-tight text-ink">
                  {routine.name}
                </h3>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => beginRoutine(routine)}
                  className="min-h-11 rounded-2xl border border-black/[0.08] bg-ink px-3 font-sans text-xs font-semibold text-card disabled:opacity-40"
                >
                  Start
                </button>
              </div>
              <ol className="mt-2 flex flex-col gap-1">
                {routine.lines.map((line) => (
                  <li key={line.id} className="font-sans text-sm text-ink">
                    <span className="font-semibold">
                      {line.exercises?.name ?? "Exercise"}
                    </span>
                    <span className="text-muted">
                      {" "}
                      · {line.target_sets ?? "?"}×{line.target_reps ?? "?"}
                      {line.rest_s != null ? ` · ${line.rest_s}s rest` : ""}
                    </span>
                  </li>
                ))}
              </ol>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
