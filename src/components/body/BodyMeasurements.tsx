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
import { Segmented } from "@/components/ui/Segmented";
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

const KIND_OPTIONS = MEASUREMENT_KINDS.filter((id) => id !== "weight").map((id) => ({
  id,
  label: id === "body_fat" ? "Fat %" : KIND_META[id].label,
}));

/** One thing at a time: weight on its own, or the tape-measure ones together. */
export function BodyMeasurements({ units, show }: { units: string; show: "weight" | "sizes" }) {
  const imperial = units === "imperial";
  const [kind, setKind] = useState<MeasurementKind>(show === "weight" ? "weight" : KIND_OPTIONS[0]!.id);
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

  const latest = kindRows.at(-1);
  const recent = [...kindRows].reverse().slice(0, 12);

  return (
    <section className="surface p-5">
      <div className="flex items-end justify-between gap-3">
        <h2 className="min-w-0 text-2xl font-bold tracking-[-0.035em] text-ink">{show === "weight" ? "Weight" : "Measurements"}</h2>
        {show === "weight" && weightAvg7d != null ? (
          <p className="min-w-0 text-right text-sm tabular-nums text-muted">
            7-day average{" "}
            <span className="font-semibold text-ink">
              {formatNum(displayValue("weight", weightAvg7d, imperial))}{" "}
              {imperial ? "lb" : "kg"}
            </span>
          </p>
        ) : null}
      </div>

{show === "sizes" ? (
      <Segmented
        label="Measurement"
        options={KIND_OPTIONS}
        value={kind}
        onChange={setKind}
        onCard
        className="mt-4"
      />
) : null}

      {kindRows.length > 1 ? (
        <div className="mt-4">
          <Sparkline values={chartValues} labels={chartLabels} />
        </div>
      ) : null}

      <label className="mt-4 flex items-baseline justify-center gap-2 rounded-[1.375rem] bg-fill focus-within:ring-2 focus-within:ring-ink">
        <span className="sr-only">{meta.label}</span>
        <input
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={value}
          onChange={(e) => setValue(e.target.value.replace(",", "."))}
          placeholder={latest ? formatNum(displayValue(kind, latest.value, imperial)) : kind === "weight" ? (imperial ? "176" : "80") : "0"}
          className="ring-parent h-[72px] w-32 bg-transparent text-right text-4xl font-bold tracking-[-0.04em] tabular-nums text-ink placeholder:text-[#a5a5ab]"
        />
        <span aria-hidden="true" className="w-20 text-lg font-medium text-muted">{unitLabel}</span>
      </label>
      <label className="mt-2 flex min-h-12 items-center justify-between gap-3 text-[15px] text-muted">
        Date
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="field min-h-11 rounded-full px-4 !text-[15px] font-medium text-ink"
        />
      </label>

        <button
          type="button"
          onClick={onSave}
          disabled={pending}
          className="mt-3 min-h-14 w-full rounded-full bg-ink px-3 text-base font-semibold text-card disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save"}
        </button>

      {error ? <p className="mt-3 text-sm text-tomato">{error}</p> : null}

      {recent.length > 0 ? (
        <ul className="mt-3 divide-y divide-line">
          {recent.map((r) => (
            <li
              key={r.id}
              className="flex min-h-12 items-center gap-2"
            >
              <div className="flex min-w-0 flex-1 items-baseline justify-between gap-3">
                <span className="min-w-0 truncate font-sans text-sm text-muted">
                  {r.date}
                </span>
                <span className="shrink-0 text-right font-sans text-sm font-semibold tabular-nums text-ink">
                  {formatNum(displayValue(kind, r.value, imperial))} {unitLabel}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onDelete(r.id)}
                disabled={pending}
                className="-mr-2 min-h-11 shrink-0 px-2 text-sm font-medium text-muted"
                aria-label={`Delete ${r.date} ${meta.label}`}
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
