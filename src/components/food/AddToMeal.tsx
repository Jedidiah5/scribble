"use client";

import { useEffect, useMemo, useState, useTransition } from "react";

import { macrosForGrams } from "@/lib/food/macros";
import {
  computeRecipePer100,
  isOilIngredient,
  type OilLevel,
} from "@/lib/food/recipe";
import { fetchPortions, saveFoodLog } from "@/lib/food/save-log";
import { fetchRecipeIngredients } from "@/lib/food/save-recipe";
import { saveCalibratedPortion } from "@/lib/food/portions";
import type { FoodPortion, FoodSummary, Meal } from "@/lib/food/types";
import { MEALS } from "@/lib/food/types";
import { canUseRemoteBackend } from "@/lib/auth/app-user";
import { getLocalFoodYield } from "@/lib/local/catalog";
import { tryCreateClient } from "@/lib/supabase/client";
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

const labelFor = (p: FoodPortion) =>
  p.calibrated ? p.unit_name : `${p.unit_name} (uncalibrated)`;

export function AddToMeal({
  food,
  date,
  defaultMeal,
  editing,
  onSaved,
  onCancel,
}: Props) {
  const [meal, setMeal] = useState<Meal>(editing?.meal ?? defaultMeal);
  const [grams, setGrams] = useState(editing ? String(editing.grams) : "100");
  const [portionLabel, setPortionLabel] = useState(
    editing?.portionLabel ?? "grams",
  );
  const [portions, setPortions] = useState<FoodPortion[]>([]);
  const [oilLevel, setOilLevel] = useState<OilLevel>("normal");
  const [hasOil, setHasOil] = useState(false);
  const [yieldG, setYieldG] = useState<number | null>(null);
  const [recipeLines, setRecipeLines] = useState<
    Awaited<ReturnType<typeof fetchRecipeIngredients>>
  >([]);
  const [calibrating, setCalibrating] = useState<FoodPortion | null>(null);
  const [calibrateGrams, setCalibrateGrams] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const reloadPortions = async () => {
    const rows = await fetchPortions(food.id);
    setPortions(rows);
  };

  useEffect(() => {
    let cancelled = false;
    fetchPortions(food.id)
      .then((rows) => {
        if (!cancelled) setPortions(rows);
      })
      .catch(() => {
        if (!cancelled) setPortions([]);
      });

    if (food.is_recipe) {
      Promise.all([
        fetchRecipeIngredients(food.id),
        (async () => {
          if (!canUseRemoteBackend()) return getLocalFoodYield(food.id);
          const supabase = tryCreateClient();
          if (!supabase) return getLocalFoodYield(food.id);
          const yieldRes = await supabase
            .from("foods")
            .select("cooked_yield_g")
            .eq("id", food.id)
            .maybeSingle();
          return yieldRes.data?.cooked_yield_g != null
            ? Number(yieldRes.data.cooked_yield_g)
            : null;
        })(),
      ])
        .then(([lines, yieldG]) => {
          if (cancelled) return;
          setRecipeLines(lines);
          setHasOil(lines.some(isOilIngredient));
          setYieldG(yieldG);
        })
        .catch(() => {
          if (!cancelled) {
            setHasOil(false);
            setRecipeLines([]);
          }
        });
    }

    return () => {
      cancelled = true;
    };
  }, [food.id, food.is_recipe]);

  const effectiveFood = useMemo(() => {
    if (
      !food.is_recipe ||
      !hasOil ||
      !yieldG ||
      recipeLines.length === 0 ||
      oilLevel === "normal"
    ) {
      return food;
    }
    const adjusted = computeRecipePer100(recipeLines, yieldG, oilLevel);
    return { ...food, ...adjusted };
  }, [food, hasOil, yieldG, recipeLines, oilLevel]);

  const gramsNum = Number(grams);
  const preview = useMemo(() => {
    if (!Number.isFinite(gramsNum) || gramsNum <= 0) return null;
    return macrosForGrams(effectiveFood, gramsNum);
  }, [effectiveFood, gramsNum]);

  const pickPortion = (p: FoodPortion) => {
    setGrams(String(p.grams));
    setPortionLabel(labelFor(p));
  };

  const submitCalibrate = () => {
    if (!calibrating) return;
    const g = Number(calibrateGrams);
    setError(null);
    startTransition(async () => {
      const result = await saveCalibratedPortion({
        foodId: food.id,
        unitName: calibrating.unit_name,
        grams: g,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setCalibrating(null);
      setCalibrateGrams("");
      await reloadPortions();
      setGrams(String(result.portion.grams));
      setPortionLabel(result.portion.unit_name);
    });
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
        oilLevel: food.is_recipe && hasOil ? oilLevel : undefined,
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
          <h2 className="font-sans text-3xl font-bold tracking-tight text-ink">{food.name}</h2>
          <p className="mt-1 font-sans text-sm text-muted">
            {Math.round(effectiveFood.kcal_per_100g)} kcal / 100 g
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
              className={`min-h-11 rounded-2xl px-2 font-sans text-sm font-semibold ${
                meal === m.id
                  ? "bg-ink text-card"
                  : "btn-quiet"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </fieldset>

      {hasOil ? (
        <fieldset>
          <legend className="font-sans text-sm font-semibold">Oil</legend>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {(["light", "normal", "heavy"] as const).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setOilLevel(level)}
                aria-pressed={oilLevel === level}
                className={`min-h-11 rounded-2xl px-2 text-sm font-semibold capitalize ${
                  oilLevel === level
                    ? "bg-ink text-card"
                    : "btn-quiet"
                }`}
              >
                {level}
              </button>
            ))}
          </div>
          <p className="mt-1 font-sans text-xs text-muted">
            Oil changes the calories more than anything else here.
          </p>
        </fieldset>
      ) : null}

      {portions.length > 0 ? (
        <div>
          <p className="font-sans text-sm font-semibold">Portions</p>
          <div className="mt-2 flex flex-col gap-2">
            {portions.map((p) => (
              <div key={p.id} className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => pickPortion(p)}
                  aria-pressed={portionLabel === labelFor(p)}
                  className={`min-h-12 flex-1 rounded-2xl px-4 text-left text-sm font-semibold capitalize ${
                    portionLabel === labelFor(p)
                      ? "bg-ink text-card"
                      : "btn-quiet"
                  }`}
                >
                  {p.unit_name}
                  {!p.calibrated ? " *" : ""} <span className="font-normal normal-case opacity-70">{p.grams} g</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCalibrating(p);
                    setCalibrateGrams(String(p.grams));
                  }}
                  className="btn-quiet min-h-11 rounded-full px-3 font-sans text-xs font-semibold"
                >
                  Calibrate
                </button>
              </div>
            ))}
          </div>
          <p className="mt-1 font-sans text-xs text-muted">
            * Typical size. Weigh yours once and tap Calibrate.
          </p>
        </div>
      ) : null}

      {calibrating ? (
        <div className="surface-inset rounded-2xl p-3">
          <p className="font-sans text-sm font-semibold">
            Calibrate “{calibrating.unit_name}”
          </p>
          <label className="mt-2 block" htmlFor="cal-grams">
            <span className="font-sans text-xs text-muted">Your weighed grams</span>
            <input
              id="cal-grams"
              type="number"
              inputMode="decimal"
              min={1}
              value={calibrateGrams}
              onChange={(e) => setCalibrateGrams(e.target.value)}
              className="field mt-1 min-h-11 w-full rounded-2xl px-3"
            />
          </label>
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={() => setCalibrating(null)}
              className="btn-quiet min-h-11 flex-1 rounded-full px-2 font-sans text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={submitCalibrate}
              disabled={pending}
              className="min-h-11 flex-1 rounded-full bg-ink px-2 font-sans text-xs font-semibold text-card"
            >
              Save mine
            </button>
          </div>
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
          className="mt-1 field min-h-11 w-full rounded-2xl px-3"
        />
      </label>

      {preview ? (
        <p className="font-sans text-xl font-semibold tracking-tight tabular-nums text-ink">
          {preview.kcal} kcal · P {preview.protein} · C {preview.carbs} · F{" "}
          {preview.fat}
        </p>
      ) : null}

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
          disabled={pending || !preview}
          className="min-h-11 flex-[1.4] rounded-full bg-ink px-3 font-sans text-sm font-semibold text-card disabled:opacity-40"
        >
          {pending ? "Saving…" : editing ? "Update" : "Add to diary"}
        </button>
      </div>
    </div>
  );
}
