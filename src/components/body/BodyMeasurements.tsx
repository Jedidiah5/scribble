"use client";

import { useCallback, useEffect, useMemo, useState, useTransition } from "react";

import { cmFromIn, inFromCm, kgFromLb, lbFromKg } from "@/lib/nutrition/units";
import {
  fetchMeasurements,
  saveMeasurement,
  softDeleteMeasurement,
} from "@/lib/body/save-measurement";
import { sevenDayWeightAverage } from "@/lib/body/average";
import {
  KIND_META,
  MEASUREMENT_KINDS,
  type BodyMeasurement,
  type MeasurementKind,
} from "@/lib/body/types";
import { Sparkline } from "@/components/train/Sparkline";

function todayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function displayValue(kind: MeasurementKind, stored: number, imperial: boolean) {
  if (kind === "body_fat") return stored;
  if (kind === "weight") return imperial ? lbFromKg(stored) : stored;
  return imperial ? inFromCm(stored) : stored;
}

function toStored(kind: MeasurementKind, display: number, imperial: boolean) {
  if (kind === "body_fat") return display;
  if (kind === "weight") return imperial ? kgFromLb(display) : display;
  return imperial ? cmFromIn(display) : display;
}

function formatNum(n: number) {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

export function BodyMeasurements({ units }: { units: string }) {
  const imperial = units === "imperial";
  const [kind, setKind] = useState<MeasurementKind>("weight");
  const [date, setDate] = useState(todayISO);
  const [value, setValue] = useState("");
  const [rows, setRows] = useState<BodyMeasurement[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const reload = useCallback(async () => {
    const result = await fetchMeasurements();
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError(null);
    setRows(result.rows);
  }, []);

  useEffect(() => {
    let alive = true;
    fetchMeasurements().then((result) => {
      if (!alive) return;
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setError(null);
      setRows(result.rows);
    });
    return () => {
      alive = false;
    };
  }, []);

  const kindRows = useMemo(
    () => rows.filter((r) => r.kind === kind),
    [rows, kind],
  );

  const chartValues = useMemo(
    () => kindRows.map((r) => displayValue(kind, r.value, imperial)),
    [kindRows, kind, imperial],
  );
  const chartLabels = useMemo(
    () => kindRows.map((r) => r.date.slice(5)),
    [kindRows],
  );

  const weightAvg7d = useMemo(() => {
    const weights = rows.filter((r) => r.kind === "weight");
    return sevenDayWeightAverage(weights, todayISO());
  }, [rows]);

  const meta = KIND_META[kind];
  const unitLabel = imperial ? meta.unitImperial : meta.unit;

  function onSave() {
    const parsed = Number(value);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setError("Enter a positive number");
      return;
    }
    const stored = toStored(kind, parsed, imperial);
    startTransition(async () => {
      const result = await saveMeasurement({ date, kind, value: stored });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setValue("");
      await reload();
    });
  }

  function onDelete(id: string) {
    startTransition(async () => {
      const result = await softDeleteMeasurement(id);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      await reload();
    });
  }

  const recent = [...kindRows].reverse().slice(0, 12);

  return (
    <section className="flex flex-col gap-4">
      <header>
        <h2 className="font-display text-2xl text-ink">Body</h2>
        <p className="mt-1 font-sans text-sm text-muted">
          Log weight and measurements. Weight shows a 7-day average.
        </p>
      </header>

      {weightAvg7d != null ? (
        <div className="rounded-sm border-[1.5px] border-ink bg-kraft/30 p-4 shadow-[2px_2px_0_0_var(--ink)]">
          <p className="font-sans text-xs font-semibold uppercase tracking-widest text-muted">
            7-day weight avg
          </p>
          <p className="mt-1 font-display text-3xl text-ink">
            {formatNum(displayValue("weight", weightAvg7d, imperial))}
            <span className="ml-1 font-sans text-base text-muted">
              {imperial ? "lb" : "kg"}
            </span>
          </p>
        </div>
      ) : null}

      <div className="rounded-sm border-[1.5px] border-ink bg-card p-4 shadow-[2px_2px_0_0_var(--ink)]">
        <div className="flex flex-wrap gap-2">
          {MEASUREMENT_KINDS.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setKind(k)}
              className={`min-h-11 rounded-sm border-[1.5px] px-3 font-sans text-sm font-semibold ${
                kind === k
                  ? "border-ink bg-ink text-card"
                  : "border-ink bg-card text-ink"
              }`}
            >
              {KIND_META[k].label}
            </button>
          ))}
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 font-sans text-sm text-muted">
            Date
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="min-h-11 rounded-sm border-[1.5px] border-ink bg-paper px-3 font-sans text-ink"
            />
          </label>
          <label className="flex flex-col gap-1 font-sans text-sm text-muted">
            {meta.label} ({unitLabel})
            <input
              type="number"
              inputMode="decimal"
              step="any"
              min={0}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              className="min-h-11 rounded-sm border-[1.5px] border-ink bg-paper px-3 font-sans text-ink"
              placeholder={`e.g. ${kind === "weight" ? (imperial ? "176" : "80") : "…"}`}
            />
          </label>
        </div>

        <button
          type="button"
          onClick={onSave}
          disabled={pending}
          className="mt-4 min-h-11 w-full rounded-sm border-[1.5px] border-ink bg-ink px-3 font-sans text-sm font-semibold text-card disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save"}
        </button>
      </div>

      {error ? <p className="font-sans text-sm text-tomato">{error}</p> : null}

      <div className="rounded-sm border-[1.5px] border-ink bg-card p-4 shadow-[2px_2px_0_0_var(--ink)]">
        <h3 className="font-display text-xl text-ink">{meta.label} trend</h3>
        <div className="mt-3">
          <Sparkline values={chartValues} labels={chartLabels} />
        </div>
      </div>

      {recent.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {recent.map((r) => (
            <li
              key={r.id}
              className="flex min-h-11 items-center justify-between gap-2 rounded-sm border-[1.5px] border-ink bg-card px-3 py-2"
            >
              <span className="font-sans text-sm text-ink">
                {r.date} · {formatNum(displayValue(kind, r.value, imperial))}{" "}
                {unitLabel}
              </span>
              <button
                type="button"
                onClick={() => onDelete(r.id)}
                disabled={pending}
                className="min-h-11 min-w-11 rounded-sm border-[1.5px] border-ink px-2 font-sans text-xs font-semibold text-muted"
                aria-label={`Delete ${r.date} ${meta.label}`}
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="font-hand text-xl text-pen">No entries yet for this kind.</p>
      )}
    </section>
  );
}
