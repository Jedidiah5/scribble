"use client";

import { useEffect, useMemo, useState } from "react";

import { estimateOneRm } from "@/lib/nutrition/onerm";
import { demoForExercise } from "@/lib/train/exercise-demos";
import type { FigureSex } from "@/lib/train/figure-sex";
import {
  fetchExerciseHistory,
  type ExerciseHistorySession,
} from "@/lib/train/exercise-history";
import type { ExerciseSummary } from "@/lib/train/types";
import { ExerciseDemo } from "./ExerciseDemo";

type Tab = "summary" | "history" | "howto";

export function ExerciseDetail({
  exercise,
  sex,
  onBack,
}: {
  exercise: ExerciseSummary;
  sex: FigureSex;
  onBack: () => void;
}) {
  const demo = demoForExercise(exercise.name);
  const shares = useMemo(
    () => demo?.muscles.map((muscle) => muscle.share) ?? [],
    [demo],
  );
  const [tab, setTab] = useState<Tab>("summary");
  const [sessions, setSessions] = useState<ExerciseHistorySession[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    fetchExerciseHistory(exercise.id)
      .then((rows) => {
        if (alive) setSessions(rows);
      })
      .catch((err) => {
        if (alive) {
          setError(err instanceof Error ? err.message : "Could not load history");
        }
      });
    return () => {
      alive = false;
    };
  }, [exercise.id]);

  const summary = useMemo(() => summarize(sessions), [sessions]);
  const primary = demo?.muscles[0]?.name ?? exercise.muscle_group ?? "—";
  const secondary =
    demo?.muscles
      .slice(1)
      .map((muscle) => muscle.name)
      .join(", ") || "—";

  return (
    <section className="glass-strong glass-dialog scribble-sheet flex flex-1 flex-col gap-4 rounded-3xl p-4">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onBack}
          className="glass-pill min-h-11 rounded-full px-3 font-sans text-sm font-semibold"
        >
          Back
        </button>
        <h1 className="font-sans text-2xl font-semibold tracking-tight text-ink">
          {exercise.name}
        </h1>
      </div>

      {demo ? (
        <ExerciseDemo clipId={demo.clipId} shares={shares} sex={sex} />
      ) : (
        <div className="flex h-40 items-center justify-center rounded-2xl bg-fill px-4 text-center font-sans text-sm text-muted">
          No 3D demo for this lift yet. Use the How to tab for the movement.
        </div>
      )}

      <p className="font-sans text-sm text-ink">
        <span className="font-semibold">Primary:</span> {primary}
        <span className="text-muted"> · </span>
        <span className="font-semibold">Secondary:</span> {secondary}
      </p>
      <p className="font-sans text-xs text-muted">
        {[exercise.muscle_group, exercise.equipment, exercise.type]
          .filter(Boolean)
          .join(" · ")}
      </p>

      <div className="flex gap-2">
        {(
          [
            ["summary", "Summary"],
            ["history", "History"],
            ["howto", "How to"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-pressed={tab === id}
            onClick={() => setTab(id)}
            className={`min-h-11 rounded-full px-3 font-sans text-sm font-semibold ${
              tab === id ? "bg-ink text-card" : "glass-pill text-ink"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {error ? <p className="font-sans text-sm text-tomato">{error}</p> : null}

      {tab === "summary" ? (
        <div className="grid grid-cols-2 gap-3">
          <SummaryCard
            label="Heaviest set"
            value={
              summary.heaviestKg != null
                ? `${summary.heaviestKg} kg`
                : "No sets yet"
            }
          />
          <SummaryCard
            label="Est. 1RM"
            value={
              summary.bestOneRm != null
                ? `${summary.bestOneRm} kg`
                : "No sets yet"
            }
          />
        </div>
      ) : null}

      {tab === "history" ? (
        sessions.length === 0 ? (
          <p className="font-sans text-sm text-muted">
            Finish a workout with this lift to see history here.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {sessions.map((session) => (
              <li
                key={session.workoutId}
                className="glass-inset rounded-2xl px-3 py-2"
              >
                <p className="font-sans text-sm font-semibold text-ink">
                  {session.date}
                </p>
                <p className="font-sans text-xs text-muted">
                  {session.sets
                    .map(
                      (set) =>
                        `${set.weightKg ?? "—"} kg × ${set.reps ?? "—"}`,
                    )
                    .join(" · ")}
                </p>
              </li>
            ))}
          </ul>
        )
      ) : null}

      {tab === "howto" ? (
        <ol className="flex list-decimal flex-col gap-2 pl-5 font-sans text-sm text-ink">
          {(demo?.steps ?? fallbackSteps(exercise)).map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      ) : null}
    </section>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="glass rounded-2xl p-3">
      <p className="font-sans text-xs font-semibold uppercase tracking-widest text-muted">
        {label}
      </p>
      <p className="mt-1 font-sans text-2xl font-semibold tracking-tight tabular-nums text-ink">
        {value}
      </p>
    </div>
  );
}

function summarize(sessions: ExerciseHistorySession[]): {
  heaviestKg: number | null;
  bestOneRm: number | null;
} {
  let heaviestKg: number | null = null;
  let bestOneRm: number | null = null;
  for (const session of sessions) {
    for (const set of session.sets) {
      if (set.weightKg == null || set.reps == null || set.reps <= 0) continue;
      heaviestKg = Math.max(heaviestKg ?? 0, set.weightKg);
      bestOneRm = Math.max(bestOneRm ?? 0, estimateOneRm(set.weightKg, set.reps));
    }
  }
  return {
    heaviestKg: heaviestKg != null ? Math.round(heaviestKg * 10) / 10 : null,
    bestOneRm: bestOneRm != null ? Math.round(bestOneRm * 10) / 10 : null,
  };
}

function fallbackSteps(exercise: ExerciseSummary): string[] {
  return [
    `Set up for ${exercise.name} with a stable stance and braced trunk.`,
    "Move through a full, controlled range without bouncing.",
    "Keep the working joints stacked and stop if form breaks down.",
    "Log the set when the last clean rep is done.",
  ];
}
