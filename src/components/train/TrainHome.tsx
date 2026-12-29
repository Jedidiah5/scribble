"use client";

import { useDeferredValue, useEffect, useState, useTransition } from "react";
import { createPortal } from "react-dom";

import type { ActiveWorkout } from "@/lib/db/dexie";
import { listExercises } from "@/lib/train/exercises";
import { figureSex, type FigureSex } from "@/lib/train/figure-sex";
import { listWorkoutHistory, type WorkoutHistoryItem } from "@/lib/train/history";
import { loadFigureSex } from "@/lib/train/load-figure-sex";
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
import { ExercisePickerRow } from "./ExercisePickerRow";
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
  initialSex = "male",
}: {
  userId: string;
  autoStart?: boolean;
  initialSex?: FigureSex;
}) {
  const [mode, setMode] = useState<Mode>("home");
  const [session, setSession] = useState<ActiveWorkout | null>(null);
  const [routines, setRoutines] = useState<RoutineSummary[]>([]);
  const [recent, setRecent] = useState<WorkoutHistoryItem[]>([]);
  const [exercises, setExercises] = useState<ExerciseSummary[]>([]);
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query);
  const [muscleFilter, setMuscleFilter] = useState<MuscleMapGroup | null>(null);
  const [mapRefresh, setMapRefresh] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<string | null>(null);
  const [detail, setDetail] = useState<ExerciseSummary | null>(null);
  const [detailBack, setDetailBack] = useState<Mode>("library");
  const [sex, setSex] = useState<FigureSex>(figureSex(initialSex));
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
    loadFigureSex(initialSex)
      .then((next) => {
        if (alive) setSex(next);
      })
      .catch(() => {
        if (alive) setSex(figureSex(initialSex));
      });
    return () => {
      alive = false;
    };
  }, [initialSex]);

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
    listWorkoutHistory(5)
      .then((rows) => {
        if (alive) setRecent(rows);
      })
      .catch(() => {
        if (alive) setRecent([]);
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
    if (mode !== "library" && !(mode === "detail" && detailBack === "library")) {
      return;
    }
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
  }, [mode, deferred, muscleFilter, detailBack]);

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

  const openDetail = (exercise: ExerciseSummary, back: Mode) => {
    setDetail(exercise);
    setDetailBack(back);
    setMode("detail");
  };

  const detailSheet =
    detail != null && typeof document !== "undefined"
      ? createPortal(
          <div className="fixed inset-0 z-50 overflow-y-auto bg-black/45 px-4 pb-36 pt-4">
            <div className="mx-auto w-full max-w-lg">
              <ExerciseDetail
                exercise={detail}
                sex={sex}
                onBack={() => {
                  setDetail(null);
                  setMode(
                    detailBack === "session" && session ? "session" : detailBack,
                  );
                }}
              />
            </div>
          </div>,
          document.body,
        )
      : null;

  if ((mode === "session" || (mode === "detail" && detailBack === "session")) && session) {
    return (
      <>
        <WorkoutLogger
          key={session.id}
          initial={session}
          sex={sex}
          onExit={() => {
            void getActiveWorkout(userId).then((active) => {
              setSession(active);
              setMode("home");
            });
          }}
          onOpenExercise={(exercise) => openDetail(exercise, "session")}
          onFinished={({ volumeKg, estKcal, durationHours, muscle, isPr }) => {
            setSession(null);
            setDetail(null);
            setMapRefresh((n) => n + 1);
            const text = `Finished · ${volumeKg} kg volume · ~${estKcal} kcal · ${Math.round(durationHours * 60)} min`;
            setSummary(text);
            setCelebration({ muscle, isPr, summary: text });
            setMode("celebrate");
            void reloadRoutines();
            void listWorkoutHistory(5).then(setRecent).catch(() => setRecent([]));
          }}
        />
        {detailSheet}
      </>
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
          className="glass-pill min-h-11 w-fit rounded-full px-3 font-sans text-sm font-semibold"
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

  const tabs = (
    <div className="grid grid-cols-3 gap-2" role="tablist" aria-label="Train">
      {(
        [
          ["home", "Workouts"],
          ["history", "History"],
          ["library", "Library"],
        ] as const
      ).map(([id, label]) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={mode === id}
          onClick={() => setMode(id)}
          className={`min-h-11 rounded-full px-3 font-sans text-sm font-semibold ${
            mode === id ? "bg-ink text-card" : "glass-pill text-ink"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );

  if (mode === "library" || (mode === "detail" && detailBack === "library")) {
    return (
      <>
      <section className="scribble-enter flex flex-1 flex-col gap-4">
        {tabs}
        <h1 className="font-sans text-2xl font-semibold tracking-tight text-ink">
          Exercises
        </h1>

        <label className="block" htmlFor="ex-search">
          <span className="sr-only">Search exercises</span>
          <input
            id="ex-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Bench, squat, curl…"
            className="glass-field min-h-11 w-full rounded-2xl px-3"
            autoComplete="off"
          />
        </label>

        {muscleFilter ? (
          <div className="scribble-filter-in flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-fill px-3 py-2">
            <p className="font-sans text-sm font-semibold text-ink">
              Showing {muscleFilter.replace("_", " ")} exercises
            </p>
            <button
              type="button"
              onClick={() => setMuscleFilter(null)}
              className="glass-pill min-h-11 rounded-full px-3 font-sans text-sm font-semibold"
            >
              Clear filter
            </button>
          </div>
        ) : null}

        <button
          type="button"
          onClick={() => setMode("custom")}
          className="glass-pill min-h-11 rounded-2xl border border-dashed border-ink px-3 text-left font-sans text-sm font-semibold"
        >
          + Create custom exercise
        </button>

        {error ? <p className="font-sans text-sm text-tomato">{error}</p> : null}

        <ul className="scribble-filter-in flex flex-col gap-2">
          {exercises.map((ex) => (
            <li key={ex.id}>
              <ExercisePickerRow
                exercise={ex}
                sex={sex}
                onOpen={() => openDetail(ex, "library")}
              />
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
      {detailSheet}
      </>
    );
  }

  return (
    <section className="flex flex-1 flex-col gap-4 pb-28">
      <header>
        <p className="font-sans text-sm font-semibold uppercase tracking-widest text-muted">
          Train
        </p>
        <h1 className="mt-1 font-sans text-4xl font-semibold tracking-tight text-ink">
          Workouts
        </h1>
      </header>

      {tabs}

      {summary ? (
        <p className="glass rounded-2xl px-3 py-2 font-sans text-sm font-semibold">
          {summary}
        </p>
      ) : null}
      {error ? <p className="font-sans text-sm text-tomato">{error}</p> : null}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={beginEmpty}
          className="min-h-12 flex-1 rounded-full bg-ink px-4 font-sans text-sm font-semibold text-card disabled:opacity-40"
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
            className="glass-pill min-h-12 rounded-full px-4 font-sans text-sm font-semibold text-ink"
          >
            Resume workout
          </button>
        ) : null}
      </div>

      <div>
        <h2 className="font-sans text-2xl font-semibold tracking-tight text-ink">
          Your workouts
        </h2>
        {routines.length === 0 ? (
          <div className="glass mt-3 rounded-2xl p-4">
            <p className="font-sans text-sm text-ink">
              No saved workouts yet. Install the starter Push / Pull / Legs
              templates, or start an empty session.
            </p>
            <button
              type="button"
              disabled={pending}
              onClick={addPpl}
              className="mt-3 glass-pill min-h-11 rounded-full px-3 font-sans text-sm font-semibold disabled:opacity-40"
            >
              {pending ? "Working…" : "Install starter PPL"}
            </button>
          </div>
        ) : (
          <ul className="mt-3 flex flex-col gap-3">
            {routines.map((routine) => (
              <li key={routine.id}>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => beginRoutine(routine)}
                  className="glass pressable w-full rounded-2xl p-4 text-left disabled:opacity-40"
                >
                  <span className="block font-sans text-xl font-semibold tracking-tight text-ink">
                    {routine.name}
                  </span>
                  <span className="mt-1 block font-sans text-sm text-muted">
                    {routine.lines.length} exercise
                    {routine.lines.length === 1 ? "" : "s"} · tap to start
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-sans text-2xl font-semibold tracking-tight text-ink">
            Recent sessions
          </h2>
          <button
            type="button"
            onClick={() => setMode("history")}
            className="glass-pill min-h-11 rounded-full px-3 font-sans text-sm font-semibold"
          >
            See all
          </button>
        </div>
        {recent.length === 0 ? (
          <p className="mt-2 font-sans text-sm text-muted">
            Finished workouts will show up here.
          </p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {recent.map((row) => (
              <li key={row.id}>
                <button
                  type="button"
                  onClick={() => setMode("history")}
                  className="glass-inset flex min-h-11 w-full flex-col items-start rounded-2xl px-3 py-2 text-left"
                >
                  <span className="font-sans text-sm font-semibold text-ink">
                    {row.routineName ?? "Empty workout"}
                  </span>
                  <span className="font-sans text-xs text-muted">
                    {new Date(row.endedAt).toLocaleDateString()} · {row.setCount}{" "}
                    sets · {row.volumeKg} kg
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <TrainMuscleMap
        selected={muscleFilter}
        sex={sex}
        refreshKey={mapRefresh}
        onSelect={(group) => {
          setMuscleFilter(group);
        }}
        onShowExercises={() => setMode("library")}
      />
    </section>
  );
}
