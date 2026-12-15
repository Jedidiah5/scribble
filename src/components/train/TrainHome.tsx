"use client";

import { useDeferredValue, useEffect, useState, useTransition } from "react";

import { listExercises } from "@/lib/train/exercises";
import { installStarterPpl, listRoutines } from "@/lib/train/routines";
import type { ExerciseSummary, RoutineSummary } from "@/lib/train/types";
import { CustomExerciseForm } from "./CustomExerciseForm";

type Mode = "home" | "library" | "custom";

export function TrainHome() {
  const [mode, setMode] = useState<Mode>("home");
  const [routines, setRoutines] = useState<RoutineSummary[]>([]);
  const [exercises, setExercises] = useState<ExerciseSummary[]>([]);
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query);
  const [error, setError] = useState<string | null>(null);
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
          setError(err instanceof Error ? err.message : "Could not load routines");
        }
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (mode !== "library") return;
    let alive = true;
    const t = setTimeout(() => {
      listExercises(deferred)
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
  }, [mode, deferred]);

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

  if (mode === "custom") {
    return (
      <section className="flex flex-1 flex-col gap-4">
        <button
          type="button"
          onClick={() => setMode("library")}
          className="min-h-11 w-fit rounded-sm border-[1.5px] border-ink bg-card px-3 font-sans text-sm font-semibold"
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
            className="min-h-11 rounded-sm border-[1.5px] border-ink bg-card px-3 font-sans text-sm font-semibold"
          >
            Back
          </button>
          <h1 className="font-display text-2xl text-ink">Exercises</h1>
        </div>

        <label className="block" htmlFor="ex-search">
          <span className="sr-only">Search exercises</span>
          <input
            id="ex-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Bench, squat, curl…"
            className="min-h-11 w-full rounded-sm border-[1.5px] border-ink bg-card px-3"
            autoComplete="off"
          />
        </label>

        <button
          type="button"
          onClick={() => setMode("custom")}
          className="min-h-11 rounded-sm border-[1.5px] border-dashed border-ink bg-card px-3 text-left font-sans text-sm font-semibold"
        >
          + Create custom exercise
        </button>

        {error ? <p className="font-sans text-sm text-tomato">{error}</p> : null}

        <ul className="flex max-h-[28rem] flex-col gap-2 overflow-y-auto">
          {exercises.map((ex) => (
            <li
              key={ex.id}
              className="rounded-sm border-[1.5px] border-ink bg-card px-3 py-2 shadow-[2px_2px_0_0_var(--ink)]"
            >
              <p className="font-sans text-sm font-semibold text-ink">{ex.name}</p>
              <p className="font-sans text-xs text-muted">
                {[ex.muscle_group, ex.equipment, ex.type]
                  .filter(Boolean)
                  .join(" · ")}
                {ex.owner_id ? " · yours" : ""}
              </p>
            </li>
          ))}
          {exercises.length === 0 ? (
            <li className="font-sans text-sm text-muted">
              No exercises yet. Run{" "}
              <code className="font-mono text-xs">npm run seed:exercises</code>{" "}
              or create a custom one.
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
          <h1 className="mt-1 font-display text-4xl text-ink">Workouts</h1>
        </div>
        <button
          type="button"
          onClick={() => setMode("library")}
          className="min-h-11 rounded-sm border-[1.5px] border-ink bg-card px-3 font-sans text-sm font-semibold"
        >
          Exercise library
        </button>
      </header>

      {error ? <p className="font-sans text-sm text-tomato">{error}</p> : null}

      <div className="rounded-sm border-[1.5px] border-ink bg-kraft/35 p-4 shadow-[3px_3px_0_0_var(--ink)]">
        <h2 className="font-hand text-2xl font-bold text-ink">Routines</h2>
        <p className="mt-1 font-sans text-sm text-muted">
          Starter Push / Pull / Legs. Logging sessions lands in M11.
        </p>
        <button
          type="button"
          disabled={pending}
          onClick={addPpl}
          className="mt-3 min-h-11 rounded-sm border-[1.5px] border-ink bg-ink px-3 font-sans text-sm font-semibold text-card disabled:opacity-40"
        >
          {pending ? "Installing…" : "Install starter PPL"}
        </button>
      </div>

      {routines.length === 0 ? (
        <p className="font-sans text-sm text-muted">
          No routines yet. Install starter PPL or wait for the logger in M11.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {routines.map((routine) => (
            <li
              key={routine.id}
              className="rounded-sm border-[1.5px] border-ink bg-card p-4 shadow-[2px_2px_0_0_var(--ink)]"
            >
              <h3 className="font-hand text-2xl font-bold text-ink">
                {routine.name}
              </h3>
              <ol className="mt-2 flex flex-col gap-1">
                {routine.lines.map((line) => (
                  <li
                    key={line.id}
                    className="font-sans text-sm text-ink"
                  >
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
