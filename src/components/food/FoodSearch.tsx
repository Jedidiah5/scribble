"use client";

import { useDeferredValue, useEffect, useState } from "react";

import { createClient } from "@/lib/supabase/client";
import { searchFoods } from "@/lib/food/search";
import type { FoodSummary } from "@/lib/food/types";
import { ConfidenceBadge } from "./ConfidenceBadge";

type Props = {
  userId: string;
  onSelect: (food: FoodSummary) => void;
  onCreateManual: () => void;
};

export function FoodSearch({ userId, onSelect, onCreateManual }: Props) {
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query);
  const [results, setResults] = useState<FoodSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const q = deferred.trim();

    async function run() {
      setLoading(true);
      setError(null);
      try {
        const supabase = createClient();
        const foods = await searchFoods(supabase, userId, q);
        if (!cancelled) setResults(foods);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Search failed");
          setResults([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    const t = setTimeout(run, q.length === 0 ? 0 : 200);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [deferred, userId]);

  return (
    <div className="flex flex-col gap-3">
      <label className="block" htmlFor="food-search">
        <span className="font-sans text-sm font-semibold">Search foods</span>
        <input
          id="food-search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="iyan, egusi, baked beans…"
          className="mt-1 min-h-11 w-full rounded-sm border-[1.5px] border-ink bg-card px-3"
          autoComplete="off"
        />
      </label>

      <button
        type="button"
        onClick={onCreateManual}
        className="min-h-11 rounded-sm border-[1.5px] border-dashed border-ink bg-card px-3 text-left font-sans text-sm font-semibold"
      >
        + Create custom food
      </button>

      {loading ? (
        <p className="font-sans text-sm text-muted">Searching…</p>
      ) : null}
      {error ? <p className="font-sans text-sm text-tomato">{error}</p> : null}

      <ul className="flex max-h-80 flex-col gap-2 overflow-y-auto">
        {results.map((food) => (
          <li key={food.id}>
            <button
              type="button"
              onClick={() => onSelect(food)}
              className="flex min-h-11 w-full items-start justify-between gap-3 rounded-sm border-[1.5px] border-ink bg-card px-3 py-2 text-left shadow-[2px_2px_0_0_var(--ink)]"
            >
              <span>
                <span className="block font-sans text-sm font-semibold text-ink">
                  {food.name}
                </span>
                <span className="mt-0.5 block font-sans text-xs text-muted">
                  {Math.round(food.kcal_per_100g)} kcal / 100 g · {food.source}
                </span>
              </span>
              <ConfidenceBadge confidence={food.confidence} />
            </button>
          </li>
        ))}
        {!loading && results.length === 0 ? (
          <li className="font-sans text-sm text-muted">
            {query.trim().length < 2
              ? "Recent foods show here once you log something. Type at least 2 letters to search."
              : "No matches. Try another name or create a custom food."}
          </li>
        ) : null}
      </ul>
    </div>
  );
}
