"use client";

import { useDeferredValue, useEffect, useState, useTransition } from "react";

import {
  listFavouriteFoods,
  listFavouriteIds,
  toggleFavourite,
} from "@/lib/food/favourites";
import { canUseRemoteBackend } from "@/lib/auth/app-user";
import { listStarterLocalFoods, searchLocalFoods } from "@/lib/local/catalog";
import { tryCreateClient } from "@/lib/supabase/client";
import { hasGoodLocalMatch, searchFoods } from "@/lib/food/search";
import type { FoodSummary } from "@/lib/food/types";
import type { UsdaMappedFood } from "@/lib/food/usda";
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
  const [favourites, setFavourites] = useState<FoodSummary[]>([]);
  const [favouriteIds, setFavouriteIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [usdaOpen, setUsdaOpen] = useState(false);
  const [usdaResults, setUsdaResults] = useState<UsdaMappedFood[]>([]);
  const [usdaLoading, setUsdaLoading] = useState(false);
  const [usdaError, setUsdaError] = useState<string | null>(null);
  const [pendingFav, startFav] = useTransition();
  const [starters, setStarters] = useState<FoodSummary[]>([]);

  useEffect(() => {
    let cancelled = false;
    listFavouriteFoods()
      .then((rows) => {
        if (cancelled) return;
        setFavourites(rows);
        setFavouriteIds(new Set(rows.map((f) => f.id)));
      })
      .catch(() => {
        if (!cancelled) {
          setFavourites([]);
          setFavouriteIds(new Set());
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const q = deferred.trim();

    async function run() {
      setLoading(true);
      setError(null);
      setUsdaOpen(false);
      setUsdaResults([]);
      setUsdaError(null);
      try {
        if (!canUseRemoteBackend()) {
          const foods = q ? await searchLocalFoods(q, 25) : [];
          if (!cancelled) {
            setResults(foods);
            if (!q) setStarters(await listStarterLocalFoods());
          }
          return;
        }
        const supabase = tryCreateClient();
        if (!supabase) {
          const foods = q ? await searchLocalFoods(q, 25) : [];
          if (!cancelled) {
            setResults(foods);
            if (!q) setStarters(await listStarterLocalFoods());
          }
          return;
        }
        const ids =
          favouriteIds.size > 0 ? favouriteIds : await listFavouriteIds();
        const foods = await searchFoods(supabase, userId, q, 25, ids);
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

    const t = setTimeout(() => {
      void run();
    }, q.length === 0 ? 0 : 200);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [deferred, userId, favouriteIds]);

  const q = deferred.trim();
  const showBrowse = q.length < 2;
  const showOnline =
    q.length >= 2 && !loading && !hasGoodLocalMatch(q, results);

  const star = (foodId: string) => {
    startFav(async () => {
      const result = await toggleFavourite(foodId);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      const next = new Set(favouriteIds);
      if (result.favourited) next.add(foodId);
      else next.delete(foodId);
      setFavouriteIds(next);
      setFavourites(await listFavouriteFoods());
    });
  };

  const searchOnline = async () => {
    setUsdaOpen(true);
    setUsdaLoading(true);
    setUsdaError(null);
    try {
      const res = await fetch(
        `/api/foods/usda?q=${encodeURIComponent(q)}`,
      );
      const json: unknown = await res.json();
      if (!res.ok) {
        const msg =
          typeof json === "object" &&
          json &&
          "error" in json &&
          typeof (json as { error: unknown }).error === "string"
            ? (json as { error: string }).error
            : "USDA search failed";
        setUsdaError(msg);
        setUsdaResults([]);
        return;
      }
      setUsdaResults((json as { foods: UsdaMappedFood[] }).foods ?? []);
    } catch (err) {
      setUsdaError(err instanceof Error ? err.message : "USDA search failed");
      setUsdaResults([]);
    } finally {
      setUsdaLoading(false);
    }
  };

  const pickUsda = async (item: UsdaMappedFood) => {
    setUsdaLoading(true);
    setUsdaError(null);
    try {
      const res = await fetch("/api/foods/usda", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fdcId: item.fdcId }),
      });
      const json: unknown = await res.json();
      if (!res.ok) {
        const msg =
          typeof json === "object" &&
          json &&
          "error" in json &&
          typeof (json as { error: unknown }).error === "string"
            ? (json as { error: string }).error
            : "Could not cache USDA food";
        setUsdaError(msg);
        return;
      }
      onSelect((json as { food: FoodSummary }).food);
    } catch (err) {
      setUsdaError(err instanceof Error ? err.message : "Could not cache USDA food");
    } finally {
      setUsdaLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <label className="block" htmlFor="food-search">
        <span className="font-sans text-sm font-semibold">Search foods</span>
        <input
          id="food-search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="iyan, egusi, baked beans…"
          className="mt-1 min-h-11 w-full rounded-2xl border border-black/[0.08] bg-card px-3"
          autoComplete="off"
        />
      </label>

      <button
        type="button"
        onClick={onCreateManual}
        className="min-h-11 rounded-2xl border border-dashed border-ink bg-card px-3 text-left font-sans text-sm font-semibold"
      >
        + Create custom food
      </button>

      {loading ? (
        <p className="font-sans text-sm text-muted">Searching…</p>
      ) : null}
      {error ? <p className="font-sans text-sm text-tomato">{error}</p> : null}

      {showBrowse && favourites.length > 0 ? (
        <Section title="Favourites">
          {favourites.map((food) => (
            <FoodRow
              key={`fav-${food.id}`}
              food={food}
              favourited
              pending={pendingFav}
              onSelect={onSelect}
              onToggleFavourite={() => star(food.id)}
            />
          ))}
        </Section>
      ) : null}

      {showBrowse && starters.length > 0 ? (
        <Section title="Nigerian & UK staples">
          {starters.map((food) => (
            <FoodRow
              key={`starter-${food.id}`}
              food={food}
              favourited={favouriteIds.has(food.id)}
              pending={pendingFav}
              onSelect={onSelect}
              onToggleFavourite={() => star(food.id)}
            />
          ))}
        </Section>
      ) : null}

      {showBrowse ? (
        <Section title="Recents">
          {(() => {
            const recentOnly = results.filter((f) => !favouriteIds.has(f.id));
            if (recentOnly.length === 0) {
              return (
                <p className="font-sans text-sm text-muted">
                  {starters.length > 0
                    ? "Type a name like iyan, jollof, or baked beans."
                    : "Recent foods show here once you log something. Type at least 2 letters to search."}
                </p>
              );
            }
            return recentOnly.map((food) => (
              <FoodRow
                key={`recent-${food.id}`}
                food={food}
                favourited={false}
                pending={pendingFav}
                onSelect={onSelect}
                onToggleFavourite={() => star(food.id)}
              />
            ));
          })()}
        </Section>
      ) : (
        <ul className="flex max-h-80 flex-col gap-2 overflow-y-auto">
          {results.map((food) => (
            <FoodRow
              key={food.id}
              food={food}
              favourited={favouriteIds.has(food.id)}
              pending={pendingFav}
              onSelect={onSelect}
              onToggleFavourite={() => star(food.id)}
            />
          ))}
          {!loading && results.length === 0 ? (
            <li className="font-sans text-sm text-muted">
              No matches for that name. Try iyan, jollof, baked beans, or create
              a custom food.
            </li>
          ) : null}
        </ul>
      )}

      {showOnline ? (
        <div className="flex flex-col gap-2 border-t border-ink/15 pt-3">
          <button
            type="button"
            onClick={() => void searchOnline()}
            disabled={usdaLoading}
            className="min-h-11 rounded-2xl border border-black/[0.08] bg-fill px-3 font-sans text-sm font-semibold disabled:opacity-40"
          >
            {usdaOpen ? "Refresh online results" : "Search online (USDA)"}
          </button>
          {usdaLoading ? (
            <p className="font-sans text-sm text-muted">Searching USDA…</p>
          ) : null}
          {usdaError ? (
            <p className="font-sans text-sm text-tomato">{usdaError}</p>
          ) : null}
          {usdaOpen && !usdaLoading ? (
            <ul className="flex max-h-60 flex-col gap-2 overflow-y-auto">
              {usdaResults.length === 0 ? (
                <li className="font-sans text-sm text-muted">
                  No USDA hits for “{q}”.
                </li>
              ) : (
                usdaResults.map((item) => (
                  <li key={item.fdcId}>
                    <button
                      type="button"
                      onClick={() => void pickUsda(item)}
                      className="flex min-h-11 w-full flex-col items-start rounded-2xl border border-black/[0.08] bg-card px-3 py-2 text-left shadow-[0_4px_16px_rgba(0,0,0,0.04)]"
                    >
                      <span className="font-sans text-sm font-semibold">
                        {item.name}
                      </span>
                      <span className="font-sans text-xs text-muted">
                        {Math.round(item.kcal_per_100g)} kcal / 100 g · USDA
                        {item.dataType ? ` · ${item.dataType}` : ""}
                      </span>
                    </button>
                  </li>
                ))
              )}
            </ul>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <h2 className="font-sans text-xs font-semibold uppercase tracking-widest text-muted">
        {title}
      </h2>
      <ul className="flex max-h-56 flex-col gap-2 overflow-y-auto">{children}</ul>
    </div>
  );
}

function FoodRow({
  food,
  favourited,
  pending,
  onSelect,
  onToggleFavourite,
}: {
  food: FoodSummary;
  favourited: boolean;
  pending: boolean;
  onSelect: (food: FoodSummary) => void;
  onToggleFavourite: () => void;
}) {
  return (
    <li className="flex gap-1">
      <button
        type="button"
        onClick={() => onSelect(food)}
        className="flex min-h-11 min-w-0 flex-1 items-start justify-between gap-3 rounded-2xl border border-black/[0.08] bg-card px-3 py-2 text-left shadow-[0_4px_16px_rgba(0,0,0,0.04)]"
      >
        <span className="min-w-0">
          <span className="block truncate font-sans text-sm font-semibold text-ink">
            {food.name}
          </span>
          <span className="mt-0.5 block font-sans text-xs text-muted">
            {Math.round(food.kcal_per_100g)} kcal / 100 g · {food.source}
          </span>
        </span>
        <ConfidenceBadge confidence={food.confidence} />
      </button>
      <button
        type="button"
        aria-label={favourited ? "Remove favourite" : "Add favourite"}
        aria-pressed={favourited}
        disabled={pending}
        onClick={onToggleFavourite}
        className="min-h-11 min-w-11 rounded-full border border-black/[0.08] bg-card font-sans text-lg font-semibold text-ink disabled:opacity-40"
      >
        {favourited ? "★" : "☆"}
      </button>
    </li>
  );
}
