"use client";

import { useDeferredValue, useEffect, useState, useTransition } from "react";

import {
  listFavouriteIds,
  toggleFavourite,
} from "@/lib/food/favourites";
import { canUseRemoteBackend } from "@/lib/auth/app-user";
import {
  listRecentLocalFoods,
  searchLocalFoods,
} from "@/lib/local/catalog";
import { tryCreateClient } from "@/lib/supabase/client";
import {
  foodFromOff,
  foodFromUsda,
  mergeSearchFoods,
} from "@/lib/food/external-food";
import { searchOffFoods, type OffMappedFood } from "@/lib/food/off";
import { saveOffFood, saveUsdaFood } from "@/lib/food/save-external";
import { listRecentFoods, searchFoods } from "@/lib/food/search";
import { ensureServerFood } from "@/lib/food/server-catalog";
import type { FoodSummary } from "@/lib/food/types";
import type { UsdaMappedFood } from "@/lib/food/usda";
import {
  ONLINE_SEARCH_UNAVAILABLE,
  SAVE_FOOD_FAILED,
} from "@/lib/food/user-copy";
import { ConfidenceBadge } from "./ConfidenceBadge";

type Props = {
  userId: string;
  startQuery?: string;
  onSelect: (food: FoodSummary) => void;
  onCreateManual: () => void;
};

type PendingPick =
  | { kind: "usda"; item: UsdaMappedFood }
  | { kind: "off"; item: OffMappedFood };

type SearchHit = FoodSummary & { pending?: PendingPick };

async function fetchUsdaHits(query: string): Promise<UsdaMappedFood[]> {
  try {
    const res = await fetch(`/api/foods/usda?q=${encodeURIComponent(query)}`);
    const json: unknown = await res.json();
    if (!res.ok) {
      console.info("USDA search failed", res.status, json);
      return [];
    }
    return (json as { foods?: UsdaMappedFood[] }).foods ?? [];
  } catch (err) {
    console.info("USDA search failed", err);
    return [];
  }
}

export function FoodSearch({ userId, startQuery = "", onSelect, onCreateManual }: Props) {
  const [query, setQuery] = useState(startQuery);
  const deferred = useDeferredValue(query);
  const [results, setResults] = useState<SearchHit[]>([]);
  const [favouriteIds, setFavouriteIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingFav, startFav] = useTransition();
  const [picking, setPicking] = useState(false);

  useEffect(() => {
    let cancelled = false;
    listFavouriteIds()
      .then((ids) => {
        if (!cancelled) setFavouriteIds(ids);
      })
      .catch(() => {
        if (!cancelled) setFavouriteIds(new Set());
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const q = deferred.trim();

    async function catalogSearch(): Promise<FoodSummary[]> {
      if (!q) {
        if (!canUseRemoteBackend()) return listRecentLocalFoods(userId);
        const supabase = tryCreateClient();
        if (!supabase) return listRecentLocalFoods(userId);
        return listRecentFoods(supabase, userId);
      }

      if (!canUseRemoteBackend()) return searchLocalFoods(q, 25);
      const supabase = tryCreateClient();
      if (!supabase) return searchLocalFoods(q, 25);
      const ids =
        favouriteIds.size > 0 ? favouriteIds : await listFavouriteIds();
      return searchFoods(supabase, userId, q, 25, ids);
    }

    async function run() {
      setLoading(true);
      setError(null);
      try {
        const catalog = await catalogSearch();
        if (cancelled) return;

        if (q.length < 2) {
          setResults(catalog);
          return;
        }

        setResults(catalog);

        const [usdaFoods, offFoods] = await Promise.all([
          fetchUsdaHits(q),
          searchOffFoods(q),
        ]);
        if (cancelled) return;

        const extra: SearchHit[] = [
          ...usdaFoods.map((item) => ({
            ...foodFromUsda(item, `usda:${item.fdcId}`),
            pending: { kind: "usda" as const, item },
          })),
          ...offFoods.map((item) => ({
            ...foodFromOff(item, `off:${item.barcode}`),
            pending: { kind: "off" as const, item },
          })),
        ];
        setResults(mergeSearchFoods(catalog, extra, 40));
      } catch (err) {
        console.info("Food search failed", err);
        if (!cancelled) {
          setError(ONLINE_SEARCH_UNAVAILABLE);
          setResults([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    const t = setTimeout(() => {
      void run();
    }, q.length === 0 ? 0 : 250);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [deferred, userId, favouriteIds]);

  const q = deferred.trim();
  const showBrowse = q.length < 2;

  const star = (foodId: string) => {
    startFav(async () => {
      const supabase = canUseRemoteBackend() ? tryCreateClient() : null;
      let result: Awaited<ReturnType<typeof toggleFavourite>>;
      try {
        const id = supabase ? await ensureServerFood(supabase, foodId) : foodId;
        result = await toggleFavourite(id);
      } catch (err) {
        console.info("Could not favourite food", err);
        setError(SAVE_FOOD_FAILED);
        return;
      }
      if (!result.ok) {
        setError(result.error);
        return;
      }
      const next = new Set(favouriteIds);
      if (result.favourited) next.add(foodId);
      else next.delete(foodId);
      setFavouriteIds(next);
    });
  };

  const pick = async (food: SearchHit) => {
    const supabase = canUseRemoteBackend() ? tryCreateClient() : null;
    if (!food.pending && !supabase) {
      onSelect(food);
      return;
    }
    setPicking(true);
    setError(null);
    try {
      if (!food.pending) {
        onSelect({ ...food, id: await ensureServerFood(supabase!, food.id) });
        return;
      }
      const saved =
        food.pending.kind === "usda"
          ? await saveUsdaFood(food.pending.item)
          : await saveOffFood(food.pending.item);
      onSelect(saved);
    } catch (err) {
      console.info("Could not save online food", err);
      setError(SAVE_FOOD_FAILED);
    } finally {
      setPicking(false);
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
          placeholder="stew, egusi, baked beans…"
          className="mt-1 field min-h-11 w-full rounded-2xl px-3"
          autoComplete="off"
        />
      </label>

      <button
        type="button"
        onClick={onCreateManual}
        className="btn-quiet min-h-11 rounded-2xl px-3 text-left font-sans text-sm font-semibold"
      >
        Create custom food
      </button>

      {loading || picking ? (
        <p className="font-sans text-sm text-muted">
          {picking ? "Saving…" : "Searching…"}
        </p>
      ) : null}
      {error ? <p className="font-sans text-sm text-tomato">{error}</p> : null}

      {showBrowse ? (
        results.length > 0 ? (
          <Section title="Recents">
            {results.map((food) => (
              <FoodRow
                key={`recent-${food.id}`}
                food={food}
                favourited={favouriteIds.has(food.id)}
                pending={pendingFav}
                onSelect={() => void pick(food)}
                onToggleFavourite={() => star(food.id)}
                canFavourite
              />
            ))}
          </Section>
        ) : null
      ) : (
        <ul className="flex flex-col gap-2">
          {results.map((food) => (
            <FoodRow
              key={food.id}
              food={food}
              favourited={favouriteIds.has(food.id)}
              pending={pendingFav || picking}
              onSelect={() => void pick(food)}
              onToggleFavourite={() => star(food.id)}
              canFavourite={!food.pending}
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
      <h2 className="text-sm font-semibold text-muted">{title}</h2>
      <ul className="flex flex-col gap-2">{children}</ul>
    </div>
  );
}

function FoodRow({
  food,
  favourited,
  pending,
  onSelect,
  onToggleFavourite,
  canFavourite,
}: {
  food: FoodSummary;
  favourited: boolean;
  pending: boolean;
  onSelect: () => void;
  onToggleFavourite: () => void;
  canFavourite: boolean;
}) {
  return (
    <li className="flex gap-1">
      <button
        type="button"
        onClick={onSelect}
        className="flex min-h-11 min-w-0 flex-1 items-start justify-between gap-3 surface-inset rounded-2xl px-3 py-2 text-left"
      >
        <span className="min-w-0">
          <span className="block truncate font-sans text-sm font-semibold text-ink">
            {food.name}
          </span>
          <span className="mt-0.5 block font-sans text-xs text-muted">
            {Math.round(food.kcal_per_100g)} kcal / 100 g · {food.source === "user" ? food.confidence : food.source}
          </span>
        </span>
        <ConfidenceBadge confidence={food.confidence} />
      </button>
      {canFavourite ? (
        <button
          type="button"
          aria-label={favourited ? "Remove favourite" : "Add favourite"}
          aria-pressed={favourited}
          disabled={pending}
          onClick={onToggleFavourite}
          className="btn-quiet min-h-11 min-w-11 rounded-full font-sans text-lg font-semibold text-ink disabled:opacity-40"
        >
          {favourited ? "★" : "☆"}
        </button>
      ) : null}
    </li>
  );
}
