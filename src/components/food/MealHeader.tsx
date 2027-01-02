"use client";

import { BackButton } from "@/components/ui/BackButton";
import { MEALS, type Meal } from "@/lib/food/types";

/** The meal being added to. Tap it to switch. */
export function MealHeader({
  meal,
  onBack,
  onMeal,
}: {
  meal: Meal;
  onBack: () => void;
  onMeal: (meal: Meal) => void;
}) {
  return (
    <div className="grid grid-cols-[2.75rem_1fr_2.75rem] items-center">
      <BackButton onClick={onBack} />
      <label className="relative flex min-h-11 items-center gap-1.5 justify-self-center rounded-xl px-2 focus-within:outline-2 focus-within:outline-ink">
        <span aria-hidden="true" className="text-xl font-bold tracking-[-0.025em] text-ink">
          {MEALS.find((row) => row.id === meal)?.label}
        </span>
        <svg viewBox="0 0 14 14" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="m3 5 4 4 4-4" />
        </svg>
        <select
          aria-label="Meal"
          value={meal}
          onChange={(event) => onMeal(event.target.value as Meal)}
          className="absolute inset-0 w-full cursor-pointer opacity-0"
        >
          {MEALS.map((row) => (
            <option key={row.id} value={row.id}>
              {row.label}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
