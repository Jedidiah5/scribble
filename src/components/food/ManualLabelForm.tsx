"use client";

import { useState, useTransition } from "react";

import { saveLabelFood } from "@/lib/food/save-external";
import type { FoodSummary } from "@/lib/food/types";
import {
  MANUAL_LABEL_MESSAGE,
  SAVE_FOOD_FAILED,
} from "@/lib/food/user-copy";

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
 * Enter nutrition from the pack label when OFF misses or is incomplete.
 * Saves locally, and caches on the server when signed in.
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
      const kcalN = Number(kcal);
      const proteinN = Number(protein);
      const carbsN = Number(carbs);
      const fatN = Number(fat);
      const fibreN = Number(fibre || 0);
      if (
        !name.trim() ||
        ![kcalN, proteinN, carbsN, fatN, fibreN].every((n) => Number.isFinite(n))
      ) {
        setError("Enter a name and the nutrition numbers from the label.");
        return;
      }
      try {
        const food = await saveLabelFood({
          barcode,
          name: name.trim(),
          brand: brand.trim() || null,
          kcal_per_100g: kcalN,
          protein_per_100g: proteinN,
          carbs_per_100g: carbsN,
          fat_per_100g: fatN,
          fibre_per_100g: fibreN,
        });
        onSaved(food);
      } catch (err) {
        console.info("Label food save failed", err);
        setError(SAVE_FOOD_FAILED);
      }
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <h2 className="font-sans text-3xl font-bold tracking-tight text-ink">
        Pack label
      </h2>
      <p className="font-sans text-sm text-muted">
        {message?.trim() || MANUAL_LABEL_MESSAGE}
      </p>
      <p className="font-sans text-xs text-muted">Barcode {barcode}</p>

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
          className="btn-quiet min-h-11 flex-1 rounded-full px-3 font-sans text-sm font-semibold"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={submit}
          disabled={pending}
          className="min-h-11 flex-[1.4] rounded-full bg-ink px-3 font-sans text-sm font-semibold text-card disabled:opacity-40"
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
        className="mt-1 field min-h-11 w-full rounded-2xl px-3"
      />
    </label>
  );
}
