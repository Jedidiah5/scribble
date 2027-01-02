"use client";

import { useDeferredValue, useEffect, useState, useTransition } from "react";

import { toggleFavourite } from "@/lib/food/favourites";
import { canUseRemoteBackend } from "@/lib/auth/app-user";
import {
  keepCountryFood,
  listRecentLocalFoods,
  searchLocalFoods,
} from "@/lib/local/catalog";
import { listOf } from "@/lib/local/country-foods";
import { isCloseMatch } from "@/lib/local/search-rank";
import { tryCreateClient } from "@/lib/supabase/client";
import {
  foodFromOff,
  foodFromUsda,
  mergeSearchFoods,
} from "@/lib/food/external-food";
import { searchOffFoods, type OffMappedFood } from "@/lib/food/off";
import { saveOffFood, saveUsdaFood } from "@/lib/food/save-external";
import {
  addFoods,
  loadMyFoods,
  NO_FOODS,
  sameFoodKey,
  searchOnPhone,
  searchServer,
  type KnownFood,
  type MyFoods,
} from "@/lib/food/search";
import { ensureServerFood, hitsElsewhere, idToLog, preloadShipped } from "@/lib/food/server-catalog";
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

type SearchHit = KnownFood & { pending?: PendingPick };

/** Typing has stopped for this long before anything goes online. */
const PAUSE_MS = 300;
/** With this many foods already showing, the US list has little to add. */
const ENOUGH = 10;
const SHOWN = 40;

/** Keeps the good answer when one source is down. */
async function orNone<T>(work: Promise<T[]>): Promise<T[]> {
  try {
    return await work;
  } catch (err) {
    console.info("Part of the food search failed", err);
    return [];
  }
}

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
  const [found, setFound] = useState<{ query: string | null; foods: KnownFood[] }>({
    query: null,
    foods: [],
  });
  const [favouriteIds, setFavouriteIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingFav, startFav] = useTransition();
  const [picking, setPicking] = useState(false);

  const [mine, setMine] = useState<MyFoods>(NO_FOODS);
  const [online, setOnline] = useState<{ query: string; foods: SearchHit[] }>({
    query: "",
    foods: [],
  });

  // Everything the phone needs is fetched up front, while they start typing.
  useEffect(() => {
    void preloadShipped();
    const supabase = canUseRemoteBackend() ? tryCreateClient() : null;
    if (!supabase) return;
    let cancelled = false;
    loadMyFoods(supabase, userId)
      .then((foods) => {
        if (cancelled) return;
        setMine(foods);
        setFavouriteIds(new Set(foods.favourites.map((food) => food.id)));
      })
      .catch((err: unknown) => console.info("Could not load your foods", err));
    return () => {
      cancelled = true;
    };
  }, [userId]);

  // 1. Straight away, from the phone.
  useEffect(() => {
    const q = deferred.trim();
    let cancelled = false;
    const local = canUseRemoteBackend()
      ? searchOnPhone(q, mine)
      : q.length < 2
        ? listRecentLocalFoods(userId)
        : searchLocalFoods(q, 25);
    local
      .then((foods) => {
        if (cancelled) return;
        setError(null);
        setFound({ query: q, foods });
      })
      .catch((err: unknown) => {
        console.info("Food search failed", err);
        if (!cancelled) setError(ONLINE_SEARCH_UNAVAILABLE);
      });
    return () => {
      cancelled = true;
    };
  }, [deferred, mine, userId]);

  // 2. Once they pause, whatever only the internet knows. It goes underneath.
  const shownCount = found.query === deferred.trim() ? found.foods.length : null;
  const needsUsda = shownCount != null && shownCount < ENOUGH;
  const ready = shownCount != null;
  // Nothing from home fits, so an exact food from another country goes on top.
  const missing = ready && !found.foods.some((food) => isCloseMatch(food, deferred));
  useEffect(() => {
    const q = deferred.trim();
    if (q.length < 2 || !ready) return;
    let cancelled = false;
    const add = (foods: SearchHit[]) => {
      if (cancelled) return;
      setOnline((now) => ({
        query: q,
        foods: now.query === q ? addFoods(now.foods, foods, SHOWN) : foods,
      }));
    };
    const timer = setTimeout(() => {
      setLoading(true);
      const supabase = canUseRemoteBackend() ? tryCreateClient() : null;
      const elsewhere =
        needsUsda || missing ? orNone(hitsElsewhere(q, missing ? SHOWN / 2 : ENOUGH)).then(add) : null;
      void Promise.all([
        elsewhere,
        supabase ? orNone(searchServer(supabase, q)).then(add) : null,
        needsUsda
          ? fetchUsdaHits(q).then((items) =>
              add(
                items.map((item) => ({
                  ...foodFromUsda(item, `usda:${item.fdcId}`),
                  pending: { kind: "usda" as const, item },
                })),
              ),
            )
          : null,
        orNone(searchOffFoods(q)).then((items) =>
          add(
            items.map((item) => ({
              ...foodFromOff(item, `off:${item.barcode}`),
              pending: { kind: "off" as const, item },
            })),
          ),
        ),
      ]).finally(() => {
        if (!cancelled) setLoading(false);
      });
    }, PAUSE_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      setLoading(false);
    };
  }, [deferred, ready, needsUsda, missing]);

  const q = deferred.trim();
  const showBrowse = q.length < 2;
  // Until the new word has an answer, the last list stays up instead of flashing empty.
  const extra = !showBrowse && online.query === found.query ? online.foods : null;
  const exact = extra && missing ? extra.filter((food) => listOf(food.id) && isCloseMatch(food, q)) : [];
  const results: SearchHit[] = extra
    ? mergeSearchFoods(addFoods<SearchHit>([...exact, ...found.foods], extra, SHOWN), [], SHOWN)
    : found.foods;

  const star = (foodId: string) => {
    startFav(async () => {
      const supabase = canUseRemoteBackend() ? tryCreateClient() : null;
      let result: Awaited<ReturnType<typeof toggleFavourite>>;
      try {
        if (!supabase) await keepCountryFood(foodId);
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
    if (!food.pending) {
      if (!canUseRemoteBackend()) await keepCountryFood(food.id).catch(() => null);
      // Saving waits for this if it has to. Choosing the amount does not.
      idToLog(food.id).catch((err: unknown) => console.info("Could not add food yet", err));
      onSelect(food);
      return;
    }
    setPicking(true);
    setError(null);
    try {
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

      {picking ? <p className="font-sans text-sm text-muted">Saving…</p> : null}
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
              key={sameFoodKey(food)}
              food={food}
              favourited={favouriteIds.has(food.id)}
              pending={pendingFav || picking}
              onSelect={() => void pick(food)}
              onToggleFavourite={() => star(food.id)}
              canFavourite={!food.pending}
            />
          ))}
          {loading ? (
            <li className="font-sans text-sm text-muted" role="status">
              {results.length === 0 ? "Searching…" : "Looking online for more…"}
            </li>
          ) : null}
          {!loading && ready && results.length === 0 ? (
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
