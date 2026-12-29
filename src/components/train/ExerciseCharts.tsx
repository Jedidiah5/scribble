"use client";

import { useEffect, useState } from "react";

import {
  fetchExerciseProgress,
  listLoggedExercises,
  type ExerciseProgressPoint,
} from "@/lib/train/history";
import { Sparkline } from "./Sparkline";

type Props = {
  onBack: () => void;
};

export function ExerciseCharts({ onBack }: Props) {
  const [options, setOptions] = useState<{ id: string; name: string }[]>([]);
  const [exerciseId, setExerciseId] = useState("");
  const [name, setName] = useState("");
  const [points, setPoints] = useState<ExerciseProgressPoint[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    listLoggedExercises()
      .then((rows) => {
        if (!alive) return;
        setOptions(rows);
        if (rows[0]) setExerciseId(rows[0].id);
      })
      .catch((err) => {
        if (alive) {
          setError(
            err instanceof Error ? err.message : "Could not load exercises",
          );
        }
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!exerciseId) return;
    let alive = true;
    fetchExerciseProgress(exerciseId)
      .then((data) => {
        if (!alive) return;
        setName(data.name);
        setPoints(data.points);
      })
      .catch((err) => {
        if (alive) {
          setError(
            err instanceof Error ? err.message : "Could not load progress",
          );
        }
      });
    return () => {
      alive = false;
    };
  }, [exerciseId]);

  const labels = points.map((p) => p.date.slice(5));

  return (
    <section className="flex flex-1 flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onBack}
          className="min-h-11 rounded-2xl border border-black/[0.08] bg-card px-3 font-sans text-sm font-semibold"
        >
          Back
        </button>
        <h1 className="font-sans text-2xl font-semibold tracking-tight text-ink">Progress</h1>
      </div>

      {error ? <p className="font-sans text-sm text-tomato">{error}</p> : null}

      {options.length === 0 ? (
        <p className="font-sans text-sm text-muted">
          Log a few working sets, then charts will appear here.
        </p>
      ) : (
        <>
          <label className="block" htmlFor="chart-ex">
            <span className="font-sans text-sm font-semibold">Exercise</span>
            <select
              id="chart-ex"
              value={exerciseId}
              onChange={(e) => setExerciseId(e.target.value)}
              className="mt-1 min-h-11 w-full rounded-2xl border border-black/[0.08] bg-card px-3"
            >
              {options.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
          </label>

          <p className="font-sans text-2xl font-semibold tracking-tight text-ink">{name}</p>

          <div className="rounded-2xl border border-black/[0.08] bg-card p-3 shadow-[0_4px_16px_rgba(0,0,0,0.04)]">
            <h2 className="font-sans text-xs font-semibold uppercase tracking-widest text-muted">
              Est. 1RM (kg)
            </h2>
            <Sparkline
              values={points.map((p) => p.estOneRmKg)}
              labels={labels}
              className="mt-2"
            />
          </div>

          <div className="rounded-2xl border border-black/[0.08] bg-card p-3 shadow-[0_4px_16px_rgba(0,0,0,0.04)]">
            <h2 className="font-sans text-xs font-semibold uppercase tracking-widest text-muted">
              Top set (kg)
            </h2>
            <Sparkline
              values={points.map((p) => p.topSetKg)}
              labels={labels}
              className="mt-2"
            />
            {points.length > 0 ? (
              <p className="mt-1 font-sans text-xs text-muted">
                Latest top set: {points[points.length - 1]?.topSetKg} kg ×{" "}
                {points[points.length - 1]?.topSetReps}
              </p>
            ) : null}
          </div>

          <div className="rounded-2xl border border-black/[0.08] bg-card p-3 shadow-[0_4px_16px_rgba(0,0,0,0.04)]">
            <h2 className="font-sans text-xs font-semibold uppercase tracking-widest text-muted">
              Session volume (kg)
            </h2>
            <Sparkline
              values={points.map((p) => p.volumeKg)}
              labels={labels}
              className="mt-2"
            />
          </div>
        </>
      )}
    </section>
  );
}
