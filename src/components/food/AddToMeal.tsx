"use client";

import { useEffect, useMemo, useState, useTransition } from "react";

import { macrosForGrams } from "@/lib/food/macros";
import {
  computeRecipePer100,
  isOilIngredient,
  type OilLevel,
} from "@/lib/food/recipe";
import { countFromLabel, countLabel, plural } from "@/lib/food/count-portions";
import { fetchPortionOptions, quickPortions } from "@/lib/food/portion-options";
import { idToLog } from "@/lib/food/server-catalog";
import { saveFoodLog } from "@/lib/food/save-log";
import { fetchRecipeIngredients } from "@/lib/food/save-recipe";
import { saveCalibratedPortion } from "@/lib/food/portions";
import type { FoodPortion, FoodSummary, Meal } from "@/lib/food/types";
import { MEALS } from "@/lib/food/types";
import { SAVE_FOOD_FAILED } from "@/lib/food/user-copy";
import { canUseRemoteBackend } from "@/lib/auth/app-user";
import { getLocalFoodYield } from "@/lib/local/catalog";
import { tryCreateClient } from "@/lib/supabase/client";
import { ConfidenceBadge } from "./ConfidenceBadge";
import { CountStepper } from "./CountStepper";
import { FavouriteStar } from "./FavouriteStar";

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

const GRAMS = "grams";

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

function weightSource(portion: FoodPortion): string {
  if (portion.calibrated) return "your weight";
  return portion.from === "pack" ? "from the pack" : "typical size";
}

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
  /** What the person tapped. Until then the best guess for this food is shown. */
  const [pickedUnit, setPickedUnit] = useState<string | null>(null);
  const [typedCount, setTypedCount] = useState<string | null>(null);
  const [reweighed, setReweighed] = useState(false);
  const [portions, setPortions] = useState<FoodPortion[]>(() => quickPortions(food));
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

  const saved = editing
    ? portions
        .map((portion) => ({
          unit: portion.unit_name,
          count: countFromLabel(editing.portionLabel, portion.unit_name),
        }))
        .find((match) => match.count != null)
    : undefined;
  const unit =
    pickedUnit ??
    (editing
      ? (saved?.unit ?? GRAMS)
      : (portions.find((portion) => portion.unit_name !== "pack")?.unit_name ?? GRAMS));
  const portion = portions.find((option) => option.unit_name === unit) ?? null;
  const isSavedUnit = portion != null && saved?.unit === portion.unit_name;
  const count = typedCount ?? String((isSavedUnit && saved?.count) || 1);
  const countNum = Number(count);
  // An entry keeps the weight it was logged with, even if the usual size changed.
  const each =
    isSavedUnit && editing && saved?.count && !reweighed
      ? editing.grams / saved.count
      : (portion?.grams ?? 0);

  useEffect(() => {
    let cancelled = false;
    fetchPortionOptions(food)
      .then((rows) => {
        if (!cancelled) setPortions(rows);
      })
      .catch(() => {
        // Keep the typical size that is already showing.
      });
    const onServer = idToLog(food.id);
    onServer
      .then(async (id) => {
        // Sizes they weighed themselves are kept under the server's id.
        if (id === food.id) return;
        const rows = await fetchPortionOptions({ ...food, id });
        if (!cancelled) setPortions(rows);
      })
      .catch(() => {
        // Saving tries again and says so if it still fails.
      });

    if (food.is_recipe) {
      Promise.all([
        onServer.then(fetchRecipeIngredients),
        (async () => {
          if (!canUseRemoteBackend()) return getLocalFoodYield(food.id);
          const supabase = tryCreateClient();
          if (!supabase) return getLocalFoodYield(food.id);
          const yieldRes = await supabase
            .from("foods")
            .select("cooked_yield_g")
            .eq("id", await onServer)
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
  }, [food]);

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

  const gramsNum = portion
    ? Math.round(countNum * each * 10) / 10
    : Number(grams);
  const preview = useMemo(() => {
    if (!Number.isFinite(gramsNum) || gramsNum <= 0) return null;
    return macrosForGrams(effectiveFood, gramsNum);
  }, [effectiveFood, gramsNum]);

  const pickUnit = (next: string) => {
    if (next === GRAMS && preview) setGrams(String(Math.round(gramsNum)));
    setPickedUnit(next);
    setTypedCount(null);
    setCalibrating(null);
  };

  const submitCalibrate = () => {
    if (!calibrating) return;
    const g = Number(calibrateGrams);
    setError(null);
    startTransition(async () => {
      const foodId = await idToLog(food.id).catch(() => null);
      if (!foodId) {
        setError(SAVE_FOOD_FAILED);
        return;
      }
      const result = await saveCalibratedPortion({
        foodId,
        unitName: calibrating.unit_name,
        grams: g,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setCalibrating(null);
      setCalibrateGrams("");
      setPortions(await fetchPortionOptions({ ...food, id: foodId }));
      setPickedUnit(result.portion.unit_name);
      setReweighed(true);
    });
  };

  const submit = () => {
    setError(null);
    startTransition(async () => {
      const foodId = await idToLog(food.id).catch(() => null);
      if (!foodId) {
        setError(SAVE_FOOD_FAILED);
        return;
      }
      const result = await saveFoodLog({
        id: editing?.id,
        date,
        meal,
        foodId,
        grams: gramsNum,
        portionLabel: portion ? countLabel(countNum, portion.unit_name) : GRAMS,
        oilLevel: food.is_recipe && hasOil ? oilLevel : undefined,
      }, { ...food, id: foodId });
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
        <div className="flex shrink-0 items-center gap-2">
          <ConfidenceBadge confidence={food.confidence} />
          {canUseRemoteBackend() ? <FavouriteStar foodId={food.id} name={food.name} /> : null}
        </div>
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

      <fieldset>
        <legend className="font-sans text-sm font-semibold">
          {portion ? "How many?" : "How much?"}
        </legend>
        {portions.length > 0 ? (
          <div className="mt-2 flex flex-wrap gap-2">
            {[...portions.map((option) => option.unit_name), GRAMS].map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={unit === option}
                onClick={() => pickUnit(option)}
                className={`min-h-11 rounded-full px-4 text-sm font-semibold ${
                  unit === option ? "bg-ink text-card" : "btn-quiet"
                }`}
              >
                {option === GRAMS
                  ? "Grams"
                  : option === "pack"
                    ? "Whole pack"
                    : capital(plural(option, 2))}
              </button>
            ))}
          </div>
        ) : null}

        {portion ? (
          <div className="surface-inset mt-3 rounded-2xl p-3">
            <CountStepper
              value={count}
              unit={plural(portion.unit_name, countNum)}
              onChange={setTypedCount}
            />
            <div className="mt-1 flex items-center justify-between gap-2 pl-1">
              <p className="font-sans text-xs text-muted">
                {Math.round(each * 10) / 10} g each,{" "}
                {isSavedUnit && !reweighed ? "as you logged it" : weightSource(portion)}
              </p>
              <button
                type="button"
                onClick={() => {
                  setCalibrating(portion);
                  setCalibrateGrams(String(portion.grams));
                }}
                className="min-h-11 px-2 text-xs font-semibold text-ink underline underline-offset-2"
              >
                Change weight
              </button>
            </div>
          </div>
        ) : (
          <label className="mt-3 block" htmlFor="grams">
            <span className={portions.length > 0 ? "sr-only" : "font-sans text-xs text-muted"}>
              Grams
            </span>
            <input
              id="grams"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              value={grams}
              onChange={(e) => setGrams(e.target.value)}
              className="field mt-1 min-h-11 w-full rounded-2xl px-3"
            />
          </label>
        )}
      </fieldset>

      {calibrating ? (
        <div className="surface-inset rounded-2xl p-3">
          <p className="font-sans text-sm font-semibold">
            What does 1 {calibrating.unit_name} weigh?
          </p>
          <label className="mt-2 block" htmlFor="cal-grams">
            <span className="font-sans text-xs text-muted">
              Grams. Scribble remembers it for this food.
            </span>
            <input
              id="cal-grams"
              type="text"
              inputMode="decimal"
              autoComplete="off"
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
