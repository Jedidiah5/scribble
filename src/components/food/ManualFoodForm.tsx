"use client";

import { useState, useTransition } from "react";

import { saveUserFood } from "@/lib/food/save-food";
import type { FoodSummary } from "@/lib/food/types";

type Props = {
  onSaved: (food: FoodSummary) => void;
  onCancel: () => void;
};

export function ManualFoodForm({ onSaved, onCancel }: Props) {
  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [kcal, setKcal] = useState("");
  const [protein, setProtein] = useState("");
  const [carbs, setCarbs] = useState("");
  const [fat, setFat] = useState("");
  const [fibre, setFibre] = useState("0");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = () => {
    setError(null);
    startTransition(async () => {
      const result = await saveUserFood({
        name,
        brand: brand || null,
        kcalPer100g: Number(kcal),
        proteinPer100g: Number(protein),
        carbsPer100g: Number(carbs),
        fatPer100g: Number(fat),
        fibrePer100g: Number(fibre || 0),
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onSaved(result.food);
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <h2 className="font-sans text-3xl font-semibold tracking-tight text-ink">Custom food</h2>
      <p className="font-sans text-sm text-muted">
        Private to you. Values are per 100 g.
      </p>

      <Field id="mf-name" label="Name" value={name} onChange={setName} />
      <Field
        id="mf-brand"
        label="Brand (optional)"
        value={brand}
        onChange={setBrand}
      />
      <div className="grid grid-cols-2 gap-3">
        <Field id="mf-kcal" label="kcal" value={kcal} onChange={setKcal} number />
        <Field
          id="mf-protein"
          label="Protein g"
          value={protein}
          onChange={setProtein}
          number
        />
        <Field
          id="mf-carbs"
          label="Carbs g"
          value={carbs}
          onChange={setCarbs}
          number
        />
        <Field id="mf-fat" label="Fat g" value={fat} onChange={setFat} number />
        <Field
          id="mf-fibre"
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
          {pending ? "Saving…" : "Save food"}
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
