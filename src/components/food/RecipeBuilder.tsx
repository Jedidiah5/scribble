"use client";

import { useState, useTransition } from "react";

import { computeRecipePer100 } from "@/lib/food/recipe";
import { idToLog } from "@/lib/food/server-catalog";
import { SAVE_FOOD_FAILED } from "@/lib/food/user-copy";
import { saveUserRecipe } from "@/lib/food/save-recipe";
import type { FoodSummary } from "@/lib/food/types";
import { FoodSearch } from "./FoodSearch";

type Line = {
  food: FoodSummary;
  grams: string;
  role: "oil" | "base" | "other";
};

type Props = {
  userId: string;
  onSaved: (food: FoodSummary) => void;
  onCancel: () => void;
};

export function RecipeBuilder({ userId, onSaved, onCancel }: Props) {
  const [name, setName] = useState("");
  const [yieldG, setYieldG] = useState("500");
  const [lines, setLines] = useState<Line[]>([]);
  const [picking, setPicking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const preview =
    lines.length > 0 && Number(yieldG) > 0
      ? computeRecipePer100(
          lines.map((l) => ({
            food: l.food,
            grams: Number(l.grams) || 0,
            role: l.role,
          })),
          Number(yieldG),
          "normal",
        )
      : null;

  const submit = () => {
    setError(null);
    startTransition(async () => {
      const ids = await Promise.all(lines.map((l) => idToLog(l.food.id))).catch(() => null);
      if (!ids) {
        setError(SAVE_FOOD_FAILED);
        return;
      }
      const result = await saveUserRecipe({
        name,
        cookedYieldG: Number(yieldG),
        ingredients: lines.map((l, i) => ({
          foodId: ids[i]!,
          grams: Number(l.grams),
          role: l.role,
        })),
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onSaved(result.food);
    });
  };

  if (picking) {
    return (
      <div className="flex flex-col gap-3">
        <button
          type="button"
          onClick={() => setPicking(false)}
          className="btn-quiet min-h-11 w-fit rounded-full px-3 font-sans text-sm font-semibold"
        >
          Back to recipe
        </button>
        <FoodSearch
          userId={userId}
          onCreateManual={() => setError("Save the recipe first, then add custom foods.")}
          onSelect={(food) => {
            setLines((prev) => [
              ...prev,
              {
                food,
                grams: "100",
                role:
                  food.fat_per_100g >= 99 && food.kcal_per_100g >= 880
                    ? "oil"
                    : "other",
              },
            ]);
            setPicking(false);
          }}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <h2 className="font-sans text-3xl font-bold tracking-tight">Recipe builder</h2>
      <p className="font-sans text-sm text-muted">
        Ingredients + explicit oil + cooked yield. Macros are computed per 100 g.
      </p>

      <label className="block" htmlFor="recipe-name">
        <span className="font-sans text-sm font-semibold">Name</span>
        <input
          id="recipe-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="mt-1 field min-h-11 w-full rounded-2xl px-3"
        />
      </label>

      <label className="block" htmlFor="recipe-yield">
        <span className="font-sans text-sm font-semibold">Cooked yield (g)</span>
        <input
          id="recipe-yield"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={yieldG}
          onChange={(e) => setYieldG(e.target.value)}
          className="mt-1 field min-h-11 w-full rounded-2xl px-3"
        />
      </label>

      <ul className="flex flex-col gap-2">
        {lines.map((line, index) => (
          <li
            key={`${line.food.id}-${index}`}
            className="surface-inset rounded-2xl p-3"
          >
            <p className="font-sans text-sm font-semibold">{line.food.name}</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <label className="block">
                <span className="font-sans text-xs text-muted">Grams</span>
                <input
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  value={line.grams}
                  onChange={(e) =>
                    setLines((prev) =>
                      prev.map((l, i) =>
                        i === index ? { ...l, grams: e.target.value } : l,
                      ),
                    )
                  }
                  className="field mt-1 min-h-11 w-full rounded-2xl px-2"
                />
              </label>
              <label className="block">
                <span className="font-sans text-xs text-muted">Role</span>
                <select
                  value={line.role}
                  onChange={(e) =>
                    setLines((prev) =>
                      prev.map((l, i) =>
                        i === index
                          ? {
                              ...l,
                              role: e.target.value as Line["role"],
                            }
                          : l,
                      ),
                    )
                  }
                  className="field mt-1 min-h-11 w-full rounded-2xl px-2"
                >
                  <option value="other">Other</option>
                  <option value="base">Base</option>
                  <option value="oil">Oil</option>
                </select>
              </label>
            </div>
            <button
              type="button"
              onClick={() =>
                setLines((prev) => prev.filter((_, i) => i !== index))
              }
              className="btn-quiet mt-2 min-h-11 rounded-full px-3 font-sans text-xs font-semibold text-tomato"
            >
              Remove
            </button>
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={() => setPicking(true)}
        className="btn-quiet min-h-11 rounded-2xl px-3 font-sans text-sm font-semibold"
      >
        + Add ingredient
      </button>

      {preview ? (
        <p className="font-sans text-xl font-semibold tracking-tight">
          {preview.kcal_per_100g} kcal / 100 g · P {preview.protein_per_100g} ·
          C {preview.carbs_per_100g} · F {preview.fat_per_100g}
        </p>
      ) : null}

      {error ? <p className="font-sans text-sm text-tomato">{error}</p> : null}

      <div className="flex gap-3">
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
          disabled={pending || lines.length === 0 || !name.trim()}
          className="min-h-11 flex-[1.4] rounded-full bg-ink px-3 font-sans text-sm font-semibold text-card disabled:opacity-40"
        >
          {pending ? "Saving…" : "Save recipe"}
        </button>
      </div>
    </div>
  );
}
