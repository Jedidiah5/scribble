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
import { BackButton } from "@/components/ui/BackButton";
import { PageTitle } from "@/components/ui/PageTitle";
import { Segmented } from "@/components/ui/Segmented";
import { usePlan, usePlansSkipped } from "@/lib/train/plan-store";
import { CustomExerciseForm } from "./CustomExerciseForm";
import { ExerciseCharts } from "./ExerciseCharts";
import { ExerciseDetail } from "./ExerciseDetail";
import { AskScribby, PlanOffer, TodaysWorkout } from "./PlanCards";
import { ExercisePickerRow } from "./ExercisePickerRow";
import { TrainMuscleMap } from "./TrainMuscleMap";
import { WorkoutFinishCelebration } from "./WorkoutFinishCelebration";
import { WorkoutHistory } from "./WorkoutHistory";
import { WorkoutLogger } from "./WorkoutLogger";
import { WorkoutPlanner } from "./WorkoutPlanner";

type Mode =
  | "home"
  | "library"
  | "custom"
  | "session"
  | "history"
  | "charts"
  | "detail"
  | "celebrate"
  | "plan";

const TRAIN_TABS = [
  { id: "home", label: "Workouts" },
  { id: "library", label: "Exercises" },
] as const;

const isToday = (iso: string) => new Date(iso).toDateString() === new Date().toDateString();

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
  const [routines, setRoutines] = useState<RoutineSummary[] | null>(null);
  const plan = usePlan(userId);
  const plansSkipped = usePlansSkipped();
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

  // The detail sheet overlays the current screen, so it keeps its place.
  const screen = mode === "detail" ? detailBack : mode;

  // Each screen in this flow starts at its own top.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [screen]);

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

  /** From a plan, where only the name is known. */
  const openByName = (name: string) => {
    listExercises(name)
      .then((rows) => {
        const exercise = rows.find((row) => row.name === name);
        if (exercise) openDetail(exercise, "plan");
      })
      .catch(() => setError("Could not open that exercise."));
  };

  const openDetail = (exercise: ExerciseSummary, back: Mode) => {
    setDetail(exercise);
    setDetailBack(back);
    setMode("detail");
  };

  const detailSheet =
    detail != null && typeof document !== "undefined"
      ? createPortal(
          <div className="fixed inset-0 z-50 overflow-y-auto fade-in bg-black/45 px-4 pb-36 pt-4">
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
      <section className="push-in flex flex-1 flex-col gap-4">
        <BackButton onClick={() => setMode("library")} />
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

  if (screen === "plan") {
    return (
      <>
        <WorkoutPlanner
          sex={sex}
          start={plan ?? undefined}
          onBack={() => setMode("home")}
          onSaved={() => {
            void reloadRoutines();
            setMode("home");
          }}
          onOpenExercise={openByName}
        />
        {detailSheet}
      </>
    );
  }

  const planned = (plan?.week ?? []).flatMap(({ day, routineId }) => {
    const routine = routines?.find((row) => row.id === routineId);
    return routine ? [{ day, routine }] : [];
  });
  const notListed = new Set([
    ...planned.map(({ routine }) => routine.id),
    ...(plan?.retired ?? []),
  ]);
  const otherRoutines = (routines ?? []).filter((routine) => !notListed.has(routine.id));
  const isNew = routines != null && routines.length === 0 && recent.length === 0;
  const offerPlan = isNew && !plansSkipped && !session;

  const tabs = (
    <Segmented
      label="Train"
      options={TRAIN_TABS}
      value={screen === "library" ? "library" : "home"}
      onChange={setMode}
    />
  );

  if (mode === "library" || (mode === "detail" && detailBack === "library")) {
    return (
      <>
      <section className="flex flex-1 flex-col gap-4">
        <PageTitle>Train</PageTitle>
        {tabs}

        <label className="block" htmlFor="ex-search">
          <span className="sr-only">Search exercises</span>
          <input
            id="ex-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Bench, squat, curl…"
            className="field min-h-12 w-full rounded-full px-5"
            autoComplete="off"
          />
        </label>

        {muscleFilter ? (
          <div className="rise flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-fill px-3 py-2">
            <p className="font-sans text-sm font-semibold text-ink">
              Showing {muscleFilter.replace("_", " ")} exercises
            </p>
            <button
              type="button"
              onClick={() => setMuscleFilter(null)}
              className="btn-quiet min-h-11 rounded-full px-3 font-sans text-sm font-semibold"
            >
              Clear filter
            </button>
          </div>
        ) : null}

        <button
          type="button"
          onClick={() => setMode("custom")}
          className="btn-quiet min-h-12 rounded-full px-5 text-[15px] font-semibold"
        >
          Create custom exercise
        </button>

        {error ? <p className="font-sans text-sm text-tomato">{error}</p> : null}

        <ul className="rise flex flex-col gap-2">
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

  /** With a plan, or the offer of one, an empty workout is the second choice. */
  const planFirst = !session && (offerPlan || planned.length > 0);
  const startButtons = (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        disabled={pending}
        onClick={beginEmpty}
        className={`min-h-14 flex-1 rounded-full px-4 text-base font-semibold disabled:opacity-40 ${
          session || planFirst ? "btn-quiet" : "bg-ink text-card"
        }`}
      >
        {session ? "Start new" : "Start empty workout"}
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
          className="order-first min-h-14 flex-1 rounded-full bg-ink px-5 text-base font-semibold text-card"
        >
          Resume workout
        </button>
      ) : null}
    </div>
  );

  return (
    <>
    <section className="stagger flex flex-1 flex-col gap-4">
      <PageTitle>Train</PageTitle>
      {tabs}

      {summary ? (
        <p className="surface px-5 py-4 text-sm font-semibold">
          {summary}
        </p>
      ) : null}
      {error ? <p className="font-sans text-sm text-tomato">{error}</p> : null}

      {planFirst ? null : startButtons}

      {planned.length > 0 ? (
        <TodaysWorkout
          planned={planned}
          cardioDay={plan?.cardioDay ?? null}
          doneToday={recent.find((row) => isToday(row.endedAt))?.routineName ?? null}
          disabled={pending}
          onStart={beginRoutine}
          onChange={() => setMode("plan")}
        />
      ) : offerPlan ? (
        <PlanOffer onPlan={() => setMode("plan")} />
      ) : null}
      {planFirst ? startButtons : null}

      <div className={`surface px-5 py-4 ${planned.length > 0 && otherRoutines.length === 0 ? "hidden" : ""}`}>
        <h2 className="text-xl font-bold tracking-tight text-ink">
          {planned.length > 0 ? "Other routines" : "Routines"}
        </h2>
        {otherRoutines.length === 0 ? (
          <>
            <p className="mt-1 text-[15px] text-muted">
              Start with ready-made Push, Pull and Legs days.
            </p>
            <button
              type="button"
              disabled={pending}
              onClick={addPpl}
              className="btn-quiet mt-4 mb-1 min-h-12 w-full rounded-full px-4 text-[15px] font-semibold disabled:opacity-40"
            >
              {pending ? "Adding…" : "Add Push / Pull / Legs"}
            </button>
          </>
        ) : (
          <ul className="mt-2 divide-y divide-line">
            {otherRoutines.map((routine) => (
              <li key={routine.id}>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => beginRoutine(routine)}
                  className="press-row -mx-2 flex min-h-16 w-[calc(100%+1rem)] items-center justify-between gap-3 rounded-2xl px-2 text-left disabled:opacity-40"
                >
                  <span className="min-w-0">
                    <span className="block text-[17px] font-semibold tracking-tight text-ink">
                      {routine.name}
                    </span>
                    <span className="block text-sm text-muted">
                      {routine.lines.length} exercise
                      {routine.lines.length === 1 ? "" : "s"}
                    </span>
                  </span>
                  <span className="shrink-0 rounded-full bg-fill px-4 py-2 text-sm font-semibold text-ink">
                    Start
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {routines != null && planned.length === 0 && !offerPlan ? (
          <AskScribby onPlan={() => setMode("plan")} />
        ) : null}
      </div>

      <div className="surface px-5 py-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xl font-bold tracking-tight text-ink">Recent</h2>
          <button
            type="button"
            onClick={() => setMode("history")}
            className="-my-2 -mr-2 min-h-11 px-2 text-[15px] font-medium text-muted"
          >
            History
          </button>
        </div>
        {recent.length === 0 ? (
          <p className="mt-1 text-[15px] text-muted">
            Finished workouts show up here.
          </p>
        ) : (
          <ul className="mt-2 divide-y divide-line">
            {recent.map((row) => (
              <li key={row.id}>
                <button
                  type="button"
                  onClick={() => setMode("history")}
                  className="press-row -mx-2 flex min-h-14 w-[calc(100%+1rem)] items-center justify-between gap-3 rounded-2xl px-2 text-left"
                >
                  <span className="text-[15px] font-semibold text-ink">
                    {row.routineName ?? "Empty workout"}
                    <span className="block text-[13px] font-normal text-muted">
                      {new Date(row.endedAt).toLocaleDateString()}
                    </span>
                  </span>
                  <span className="text-right text-[13px] tabular-nums text-muted">
                    {row.setCount} sets
                    <span className="block">{row.volumeKg} kg</span>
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
        onOpenExercise={(exercise) => openDetail(exercise, "home")}
      />
    </section>
    {detailSheet}
    </>
  );
}
