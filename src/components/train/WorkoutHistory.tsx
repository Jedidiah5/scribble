"use client";

import { useEffect, useState } from "react";

import {
  fetchWorkoutSets,
  listWorkoutHistory,
  type WorkoutHistoryItem,
  type WorkoutSetDetail,
} from "@/lib/train/history";

type Props = {
  onBack: () => void;
  onOpenCharts: () => void;
};

export function WorkoutHistory({ onBack, onOpenCharts }: Props) {
  const [rows, setRows] = useState<WorkoutHistoryItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [sets, setSets] = useState<WorkoutSetDetail[]>([]);

  useEffect(() => {
    let alive = true;
    listWorkoutHistory()
      .then((data) => {
        if (alive) setRows(data);
      })
      .catch((err) => {
        if (alive) {
          setError(err instanceof Error ? err.message : "Could not load history");
        }
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!detailId) return;
    let alive = true;
    fetchWorkoutSets(detailId)
      .then((data) => {
        if (alive) setSets(data);
      })
      .catch((err) => {
        if (alive) {
          setError(err instanceof Error ? err.message : "Could not load sets");
        }
      });
    return () => {
      alive = false;
    };
  }, [detailId]);

  if (detailId) {
    const header = rows.find((r) => r.id === detailId);
    const byExercise = new Map<string, WorkoutSetDetail[]>();
    for (const s of sets) {
      const list = byExercise.get(s.exerciseId) ?? [];
      list.push(s);
      byExercise.set(s.exerciseId, list);
    }

    return (
      <section className="flex flex-1 flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setDetailId(null);
              setSets([]);
            }}
            className="min-h-11 rounded-2xl border border-black/[0.08] bg-card px-3 font-sans text-sm font-semibold"
          >
            Back
          </button>
          <h1 className="font-sans text-2xl font-semibold tracking-tight text-ink">
            {header?.routineName ?? "Workout"}
          </h1>
        </div>
        {header ? (
          <p className="font-sans text-sm text-muted">
            {new Date(header.endedAt).toLocaleString()} · {header.volumeKg} kg
            volume
            {header.estKcal != null ? ` · ~${header.estKcal} kcal` : ""}
          </p>
        ) : null}
        {[...byExercise.entries()].map(([exId, exSets]) => (
          <div
            key={exId}
            className="rounded-2xl border border-black/[0.08] bg-card p-3 shadow-[0_4px_16px_rgba(0,0,0,0.04)]"
          >
            <h2 className="font-sans text-xl font-semibold tracking-tight text-ink">
              {exSets[0]?.exerciseName}
            </h2>
            <ul className="mt-2 flex flex-col gap-1 font-sans text-sm">
              {exSets.map((s) => (
                <li key={s.id} className="text-ink">
                  {s.isWarmup ? "W" : s.setIndex + 1}.{" "}
                  {s.weightKg != null ? `${s.weightKg} kg` : "—"} ×{" "}
                  {s.reps ?? "—"}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
    );
  }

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
        <h1 className="font-sans text-2xl font-semibold tracking-tight text-ink">History</h1>
        <button
          type="button"
          onClick={onOpenCharts}
          className="ml-auto min-h-11 rounded-2xl border border-black/[0.08] bg-ink px-3 font-sans text-sm font-semibold text-card"
        >
          Charts
        </button>
      </div>

      {error ? <p className="font-sans text-sm text-tomato">{error}</p> : null}

      {rows.length === 0 ? (
        <p className="font-sans text-sm text-muted">
          No finished workouts yet. Complete a session to see it here.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {rows.map((row) => (
            <li key={row.id}>
              <button
                type="button"
                onClick={() => {
                  setSets([]);
                  setDetailId(row.id);
                }}
                className="flex min-h-11 w-full flex-col items-start rounded-2xl border border-black/[0.08] bg-card px-3 py-2 text-left shadow-[0_4px_16px_rgba(0,0,0,0.04)]"
              >
                <span className="font-sans text-sm font-semibold text-ink">
                  {row.routineName ?? "Empty workout"}
                </span>
                <span className="font-sans text-xs text-muted">
                  {new Date(row.endedAt).toLocaleDateString()} · {row.setCount}{" "}
                  sets · {row.volumeKg} kg
                  {row.estKcal != null ? ` · ~${row.estKcal} kcal` : ""}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
