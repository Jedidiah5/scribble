"use client";

import { useEffect, useMemo, useState, useTransition } from "react";

import { macrosForGrams } from "@/lib/food/macros";
import { fetchPortions, saveFoodLog } from "@/lib/food/save-log";
import type { FoodPortion, FoodSummary, Meal } from "@/lib/food/types";
import { MEALS } from "@/lib/food/types";
import { ConfidenceBadge } from "./ConfidenceBadge";

type Props = {
  food: FoodSummary;
  date: string;
  defaultMeal: Meal;
  editing?: {
    id: string;
    grams: number;
    meal: Meal;
    portionLabel: string | null;
  };
  onSaved: () => void;
  onCancel: () => void;
};

export function AddToMeal({
  food,
  date,
  defaultMeal,
  editing,
  onSaved,
  onCancel,
}: Props) {
  const [meal, setMeal] = useState<Meal>(editing?.meal ?? defaultMeal);
  const [grams, setGrams] = useState(
    editing ? String(editing.grams) : "100",
  );
  const [portionLabel, setPortionLabel] = useState(
    editing?.portionLabel ?? "grams",
  );
  const [portions, setPortions] = useState<FoodPortion[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    let cancelled = false;
    fetchPortions(food.id)
      .then((rows) => {
        if (!cancelled) setPortions(rows);
      })
      .catch(() => {
        if (!cancelled) setPortions([]);
      });
    return () => {
      cancelled = true;
    };
  }, [food.id]);

  const gramsNum = Number(grams);
  const preview = useMemo(() => {
    if (!Number.isFinite(gramsNum) || gramsNum <= 0) return null;
    return macrosForGrams(food, gramsNum);
  }, [food, gramsNum]);

  const pickPortion = (p: FoodPortion) => {
    setGrams(String(p.grams));
    setPortionLabel(
      p.calibrated ? p.unit_name : `${p.unit_name} (uncalibrated)`,
    );
  };

  const submit = () => {
    setError(null);
    startTransition(async () => {
      const result = await saveFoodLog({
        id: editing?.id,
        date,
        meal,
        foodId: food.id,
        grams: gramsNum,
        portionLabel,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onSaved();
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-hand text-3xl font-bold text-ink">{food.name}</h2>
          <p className="mt-1 font-sans text-sm text-muted">
            {Math.round(food.kcal_per_100g)} kcal / 100 g
          </p>
        </div>
        <ConfidenceBadge confidence={food.confidence} />
      </div>

      <fieldset>
        <legend className="font-sans text-sm font-semibold">Meal</legend>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {MEALS.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMeal(m.id)}
              aria-pressed={meal === m.id}
              className={`min-h-11 rounded-sm border-[1.5px] px-2 font-sans text-sm font-semibold ${
                meal === m.id
                  ? "border-tomato bg-card shadow-[2px_2px_0_0_var(--tomato)]"
                  : "border-ink bg-card"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </fieldset>

      {portions.length > 0 ? (
        <div>
          <p className="font-sans text-sm font-semibold">Portions</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {portions.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => pickPortion(p)}
                className="min-h-11 rounded-sm border-[1.5px] border-ink bg-card px-3 font-sans text-xs font-semibold"
              >
                {p.unit_name}
                {!p.calibrated ? " *" : ""} · {p.grams}g
              </button>
            ))}
          </div>
          <p className="mt-1 font-sans text-xs text-muted">
            * uncalibrated default
          </p>
        </div>
      ) : null}

      <label className="block" htmlFor="grams">
        <span className="font-sans text-sm font-semibold">Grams</span>
        <input
          id="grams"
          type="number"
          inputMode="decimal"
          min={1}
          step="1"
          value={grams}
          onChange={(e) => {
            setGrams(e.target.value);
            setPortionLabel("grams");
          }}
          className="mt-1 min-h-11 w-full rounded-sm border-[1.5px] border-ink bg-card px-3"
        />
      </label>

      {preview ? (
        <p className="font-display text-xl text-ink">
          {preview.kcal} kcal · P {preview.protein} · C {preview.carbs} · F{" "}
          {preview.fat}
        </p>
      ) : null}

      {error ? <p className="font-sans text-sm text-tomato">{error}</p> : null}

      <div className="mt-2 flex gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="min-h-11 flex-1 rounded-sm border-[1.5px] border-ink bg-card px-3 font-sans text-sm font-semibold"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={submit}
          disabled={pending || !preview}
          className="min-h-11 flex-[1.4] rounded-sm border-[1.5px] border-ink bg-ink px-3 font-sans text-sm font-semibold text-card disabled:opacity-40"
        >
          {pending ? "Saving…" : editing ? "Update" : "Add to diary"}
        </button>
      </div>
    </div>
  );
}
