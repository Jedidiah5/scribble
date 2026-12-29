"use client";

import Link from "next/link";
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

  const burnText =
    burnEst != null
      ? `About ${burnEst} kcal burned`
      : weightKg != null && heightCm != null
        ? "Add today’s count from your phone"
        : "Add your weight and height to see the burn";

  return (
    <section className="surface p-5">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-xl font-bold tracking-tight text-ink">Steps</h2>
          <p className="text-sm text-muted">{burnText}</p>
        </div>
        {!dateProp ? (
          <label>
            <span className="sr-only">Date</span>
            <input
              type="date"
              value={pickedDate}
              onChange={(e) => setPickedDate(e.target.value)}
              className="field min-h-11 rounded-full px-3 !text-sm"
            />
          </label>
        ) : null}
      </div>

      <div className="mt-4 flex gap-2">
        <label className="min-w-0 flex-1">
          <span className="sr-only">Steps</span>
          <input
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={steps}
            onChange={(e) => setSteps(e.target.value.replace(/\D/g, ""))}
            className="field min-h-12 w-full rounded-full px-5 tabular-nums"
            placeholder="8000"
          />
        </label>
        <button
          type="button"
          onClick={onSave}
          disabled={pending}
          className="min-h-12 rounded-full bg-ink px-6 text-[15px] font-semibold text-card disabled:opacity-60"
        >
          {pending ? "Saving…" : savedSteps != null ? "Update" : "Save"}
        </button>
      </div>

      {dateProp ? (
        <Link
          href="/me#apple-health"
          className="mt-1 -mb-2 inline-flex min-h-11 items-center text-sm font-medium text-muted"
        >
          Sync from Apple Health
        </Link>
      ) : null}

      {error ? <p className="mt-3 text-sm text-tomato">{error}</p> : null}
    </section>
  );
}
