"use client";

import { useState, useTransition } from "react";

import type { FoodSummary } from "@/lib/food/types";

export type LabelDraft = {
  name?: string;
  brand?: string | null;
  kcalPer100g?: number;
  proteinPer100g?: number;
  carbsPer100g?: number;
  fatPer100g?: number;
  fibrePer100g?: number;
};

type Props = {
  barcode: string;
  message?: string;
  draft?: LabelDraft;
  onSaved: (food: FoodSummary) => void;
  onCancel: () => void;
};

/**
 * Enter nutrition from the pack label when OFF misses or fails the sanity check.
 * Saves via /api/foods/ingest so the barcode is cached for the next scan.
 */
export function ManualLabelForm({
  barcode,
  message,
  draft,
  onSaved,
  onCancel,
}: Props) {
  const [name, setName] = useState(draft?.name ?? "");
  const [brand, setBrand] = useState(draft?.brand ?? "");
  const [kcal, setKcal] = useState(
    draft?.kcalPer100g != null ? String(draft.kcalPer100g) : "",
  );
  const [protein, setProtein] = useState(
    draft?.proteinPer100g != null ? String(draft.proteinPer100g) : "",
  );
  const [carbs, setCarbs] = useState(
    draft?.carbsPer100g != null ? String(draft.carbsPer100g) : "",
  );
  const [fat, setFat] = useState(
    draft?.fatPer100g != null ? String(draft.fatPer100g) : "",
  );
  const [fibre, setFibre] = useState(
    draft?.fibrePer100g != null ? String(draft.fibrePer100g) : "0",
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = () => {
    setError(null);
    startTransition(async () => {
      const res = await fetch("/api/foods/ingest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          barcode,
          name,
          brand: brand.trim() || null,
          region: "OTHER",
          source: "label",
          source_ref: `label:${barcode}`,
          confidence: "label",
          kcal_per_100g: Number(kcal),
          protein_per_100g: Number(protein),
          carbs_per_100g: Number(carbs),
          fat_per_100g: Number(fat),
          fibre_per_100g: Number(fibre || 0),
        }),
      });

      const json: unknown = await res.json();
      if (!res.ok) {
        const msg =
          typeof json === "object" &&
          json &&
          "error" in json &&
          typeof (json as { error: unknown }).error === "string"
            ? (json as { error: string }).error
            : "Could not save label food";
        setError(msg);
        return;
      }

      const food = (json as { food: FoodSummary }).food;
      onSaved(food);
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <h2 className="font-sans text-3xl font-semibold tracking-tight text-ink">Pack label</h2>
      <p className="font-sans text-sm text-muted">
        Barcode <span className="font-semibold text-ink">{barcode}</span>
        {message ? ` — ${message}` : ""}. Enter values per 100 g from the
        label.
      </p>

      <Field id="ml-name" label="Name" value={name} onChange={setName} />
      <Field
        id="ml-brand"
        label="Brand (optional)"
        value={brand}
        onChange={setBrand}
      />
      <div className="grid grid-cols-2 gap-3">
        <Field id="ml-kcal" label="kcal" value={kcal} onChange={setKcal} number />
        <Field
          id="ml-protein"
          label="Protein g"
          value={protein}
          onChange={setProtein}
          number
        />
        <Field
          id="ml-carbs"
          label="Carbs g"
          value={carbs}
          onChange={setCarbs}
          number
        />
        <Field id="ml-fat" label="Fat g" value={fat} onChange={setFat} number />
        <Field
          id="ml-fibre"
          label="Fibre g"
          value={fibre}
          onChange={setFibre}
          number
        />
      </div>

      {error ? <p className="font-sans text-sm text-tomato">{error}</p> : null}

      <div className="mt-2 flex gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="min-h-11 flex-1 rounded-2xl border border-black/[0.08] bg-card px-3 font-sans text-sm font-semibold"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={submit}
          disabled={pending}
          className="min-h-11 flex-[1.4] rounded-2xl border border-black/[0.08] bg-ink px-3 font-sans text-sm font-semibold text-card disabled:opacity-40"
        >
          {pending ? "Saving…" : "Save & log"}
        </button>
      </div>
    </div>
  );
}

function Field({
  id,
  label,
  value,
  onChange,
  number,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  number?: boolean;
}) {
  return (
    <label className="block" htmlFor={id}>
      <span className="font-sans text-sm font-semibold">{label}</span>
      <input
        id={id}
        type={number ? "number" : "text"}
        inputMode={number ? "decimal" : undefined}
        step={number ? "0.1" : undefined}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 min-h-11 w-full rounded-2xl border border-black/[0.08] bg-card px-3"
      />
    </label>
  );
}
