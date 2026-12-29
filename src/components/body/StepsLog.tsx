"use client";

import { useCallback, useEffect, useState, useTransition } from "react";

import { estimateStepsKcal } from "@/lib/nutrition/burn";
import {
  fetchStepsForDate,
  saveSteps,
} from "@/lib/body/save-steps";

function todayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

type Props = {
  weightKg: number | null;
  heightCm: number | null;
  /** When provided, lock the date (e.g. Today dashboard). */
  date?: string;
  onSaved?: () => void;
};

export function StepsLog({
  weightKg,
  heightCm,
  date: dateProp,
  onSaved,
}: Props) {
  const [pickedDate, setPickedDate] = useState(todayISO);
  const date = dateProp ?? pickedDate;
  const [steps, setSteps] = useState("");
  const [savedSteps, setSavedSteps] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const reload = useCallback(async (d: string) => {
    const result = await fetchStepsForDate(d);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError(null);
    if (result.row) {
      setSavedSteps(result.row.steps);
      setSteps(String(result.row.steps));
    } else {
      setSavedSteps(null);
      setSteps("");
    }
  }, []);

  useEffect(() => {
    let alive = true;
    fetchStepsForDate(date).then((result) => {
      if (!alive) return;
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setError(null);
      if (result.row) {
        setSavedSteps(result.row.steps);
        setSteps(String(result.row.steps));
      } else {
        setSavedSteps(null);
        setSteps("");
      }
    });
    return () => {
      alive = false;
    };
  }, [date]);

  const stepsNum = Number(steps) || 0;
  const burnEst =
    weightKg != null &&
    weightKg > 0 &&
    heightCm != null &&
    heightCm > 0 &&
    stepsNum > 0
      ? Math.round(
          estimateStepsKcal({
            steps: stepsNum,
            weightKg,
            heightCm,
          }),
        )
      : null;

  function onSave() {
    const n = Number(steps);
    if (!Number.isFinite(n) || n < 0 || !Number.isInteger(n)) {
      setError("Enter a whole number of steps");
      return;
    }
    startTransition(async () => {
      const result = await saveSteps({
        date,
        steps: n,
        source: "manual",
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setSavedSteps(result.row.steps);
      await reload(date);
      onSaved?.();
    });
  }

  return (
    <section className="flex flex-col gap-3">
      <header>
        <h2 className="font-sans text-2xl font-semibold tracking-tight text-ink">Steps</h2>
        <p className="mt-1 font-sans text-sm text-muted">
          Manual entry. Burn is an estimate (~0.5 × kg × km).
        </p>
      </header>

      <div className="rounded-2xl border border-black/[0.08] bg-card p-4 shadow-[0_4px_16px_rgba(0,0,0,0.04)]">
        {!dateProp ? (
          <label className="mb-3 flex flex-col gap-1 font-sans text-sm text-muted">
            Date
            <input
              type="date"
              value={pickedDate}
              onChange={(e) => setPickedDate(e.target.value)}
              className="min-h-11 rounded-2xl border border-black/[0.08] bg-fill px-3 font-sans text-ink"
            />
          </label>
        ) : null}

        <label className="flex flex-col gap-1 font-sans text-sm text-muted">
          Steps
          <input
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            value={steps}
            onChange={(e) => setSteps(e.target.value)}
            className="min-h-11 rounded-2xl border border-black/[0.08] bg-fill px-3 font-sans text-ink"
            placeholder="e.g. 8000"
          />
        </label>

        {burnEst != null ? (
          <p className="mt-3 font-sans text-sm text-muted">
            Est. burn ·{" "}
            <span className="font-semibold text-ink">{burnEst} kcal</span>
            {savedSteps != null ? " (saved)" : ""}
          </p>
        ) : (
          <p className="mt-3 font-sans text-sm text-muted">
            {weightKg != null && heightCm != null
              ? "Enter steps to see a burn estimate."
              : "Log weight and height to see a step burn estimate."}
          </p>
        )}

        <button
          type="button"
          onClick={onSave}
          disabled={pending}
          className="mt-4 min-h-11 w-full rounded-2xl border border-black/[0.08] bg-ink px-3 font-sans text-sm font-semibold text-card disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save steps"}
        </button>
      </div>

      {error ? <p className="font-sans text-sm text-tomato">{error}</p> : null}
    </section>
  );
}
