"use client";

import { useDeferredValue, useEffect, useRef, useState } from "react";

import { canUseRemoteBackend } from "@/lib/auth/app-user";
import {
  keepCountryFood,
  listOwnLocalFoods,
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
import { hitsElsewhere, idToLog, preloadShipped } from "@/lib/food/server-catalog";
import { deleteFoodLog, repeatFoodLogs } from "@/lib/food/save-log";
import type { FoodSummary, Meal } from "@/lib/food/types";
import type { UsdaMappedFood } from "@/lib/food/usda";
import {
  ONLINE_SEARCH_UNAVAILABLE,
  SAVE_FOOD_FAILED,
} from "@/lib/food/user-copy";

type Props = {
  userId: string;
  startQuery?: string;
  /** Shortcuts shown until they start typing. */
  children?: React.ReactNode;
  /** Lets foods be logged again straight from the list. `onChange` follows every add and undo. */
  logTo?: { date: string; meal: Meal; onChange: () => void };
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
const UNDO_MS = 5000;

type Tab = "recent" | "favourites" | "own";
const TABS: { id: Tab; label: string; empty: string }[] = [
  { id: "recent", label: "Recent", empty: "Foods you log show up here." },
  { id: "favourites", label: "Favourites", empty: "Open a food and tap the star to keep it here." },
  { id: "own", label: "My foods", empty: "Foods and recipes you make show up here." },
];

/** Kept between visits, so the list is there as soon as the page opens. */
let kept: { userId: string; mine: MyFoods } | null = null;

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

export function FoodSearch({
  userId,
  startQuery = "",
  children,
  logTo,
  onSelect,
  onCreateManual,
}: Props) {
  const [query, setQuery] = useState(startQuery);
  const deferred = useDeferredValue(query);
  const [found, setFound] = useState<{ query: string | null; foods: KnownFood[] }>({
    query: null,
    foods: [],
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);

  const [tab, setTab] = useState<Tab>("recent");
  const [added, setAdded] = useState<{ food: FoodSummary; kcal: number; id: string } | null>(null);
  const [mine, setMine] = useState<MyFoods | null>(() => (kept?.userId === userId ? kept.mine : null));
  const [online, setOnline] = useState<{ query: string; foods: SearchHit[] }>({
    query: "",
    foods: [],
  });

  // Everything the phone needs is fetched up front, while they start typing.
  useEffect(() => {
    void preloadShipped();
    const supabase = canUseRemoteBackend() ? tryCreateClient() : null;
    let cancelled = false;
    const load = supabase
      ? loadMyFoods(supabase, userId)
      : Promise.all([listRecentLocalFoods(userId), listOwnLocalFoods(userId)]).then(
          ([recent, own]): MyFoods => ({ recent, own, favourites: [] }),
        );
    load
      .then((foods) => {
        kept = { userId, mine: foods };
        if (!cancelled) setMine(foods);
      })
      .catch((err: unknown) => {
        console.info("Could not load your foods", err);
        if (!cancelled) setMine((shown) => shown ?? NO_FOODS);
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  useEffect(() => {
    if (!added) return;
    const timer = window.setTimeout(() => setAdded(null), UNDO_MS);
    return () => window.clearTimeout(timer);
  }, [added]);

  // 1. Straight away, from the phone.
  useEffect(() => {
    const q = deferred.trim();
    let cancelled = false;
    const local = canUseRemoteBackend()
      ? searchOnPhone(q, mine ?? NO_FOODS)
      : q.length < 2
        ? Promise.resolve([])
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
  }, [deferred, mine]);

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

  const adding = useRef(false);
  /** The same amount as last time, without leaving the page. */
  const addAgain = async (food: SearchHit) => {
    if (!logTo || !food.last || adding.current) return;
    adding.current = true;
    setError(null);
    try {
      const [id] = await repeatFoodLogs(
        [{ ...food.last, meal: logTo.meal, food_id: food.id, foods: { name: food.name, confidence: food.confidence } }],
        logTo.date,
      );
      setAdded({ food, kcal: food.last.kcal, id: id! });
      logTo?.onChange();
    } catch (err) {
      console.info("Could not add food again", err);
      setError(SAVE_FOOD_FAILED);
    } finally {
      adding.current = false;
    }
  };

  const undo = async () => {
    if (!added) return;
    setAdded(null);
    const result = await deleteFoodLog(added.id);
    if (!result.ok) setError(result.error);
    logTo?.onChange();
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

  const browsing = TABS.find((row) => row.id === tab)!;
  const list = showBrowse ? (mine?.[tab === "own" ? "own" : tab] ?? null) : results;
  const createButton = (
    <button
      type="button"
      onClick={onCreateManual}
      className="btn-quiet min-h-13 w-full rounded-full text-base font-semibold"
    >
      Create a food
    </button>
  );

  return (
    <div className="flex flex-col gap-3">
      <label className="flex min-h-[54px] items-center gap-3 rounded-full bg-card px-[18px] text-muted focus-within:ring-2 focus-within:ring-ink">
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="11" cy="11" r="7" />
          <path d="m16.5 16.5 4.5 4.5" />
        </svg>
        <input
          id="food-search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search any food"
          aria-label="Search any food"
          enterKeyHint="search"
          autoComplete="off"
          className="ring-parent min-h-11 min-w-0 flex-1 bg-transparent text-[17px] text-ink placeholder:text-muted"
        />
        {query ? (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => setQuery("")}
            className="-mr-2 grid size-11 shrink-0 place-items-center"
          >
            <svg viewBox="0 0 14 14" width="13" height="13" aria-hidden="true" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="m2 2 10 10M12 2 2 12" />
            </svg>
          </button>
        ) : null}
      </label>

      {showBrowse ? (
        <>
          {children}
          <div role="tablist" aria-label="Your foods" className="mt-2 flex gap-[22px] px-1 text-[17px]">
            {TABS.map((row) => (
              <button
                key={row.id}
                type="button"
                role="tab"
                aria-selected={row.id === tab}
                onClick={() => setTab(row.id)}
                className={`min-h-11 border-b-[2.5px] ${
                  row.id === tab ? "border-ink font-bold text-ink" : "border-transparent font-medium text-muted"
                }`}
              >
                {row.label}
              </button>
            ))}
          </div>
        </>
      ) : null}

      {picking ? <p className="px-1 text-[15px] text-muted">Saving…</p> : null}
      {error ? <p role="alert" className="px-1 text-[15px] text-tomato">{error}</p> : null}

      {list && list.length > 0 ? (
        <ul className="surface overflow-hidden pl-[18px]">
          {(list as SearchHit[]).map((food) => (
            <FoodRow
              key={sameFoodKey(food)}
              food={food}
              added={added?.food.id === food.id}
              disabled={picking}
              onSelect={() => void pick(food)}
              onAddAgain={logTo ? () => void addAgain(food) : undefined}
            />
          ))}
        </ul>
      ) : null}

      {showBrowse && list?.length === 0 ? (
        <p className="surface px-[18px] py-5 text-base text-muted">
          {tab === "favourites" && !canUseRemoteBackend()
            ? "Favourites need an account."
            : browsing.empty}
        </p>
      ) : null}
      {!showBrowse && loading ? (
        <p role="status" className="px-1 text-[15px] text-muted">
          {results.length === 0 ? "Searching…" : "Looking online for more…"}
        </p>
      ) : null}
      {!showBrowse && !loading && ready && results.length === 0 ? (
        <p className="px-1 text-base text-muted">
          Nothing called that. Try fewer words, or create it yourself.
        </p>
      ) : null}

      {!showBrowse || tab === "own" ? createButton : null}

      <div
        role="status"
        className={`fixed inset-x-5 bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+4.75rem)] z-50 mx-auto flex min-h-[54px] max-w-[23rem] items-center justify-between rounded-full bg-ink pl-5 pr-2 text-[15px] font-medium text-card transition-[opacity,translate] duration-250 ${
          added ? "" : "pointer-events-none translate-y-4 opacity-0"
        }`}
      >
        {added ? (
          <>
            <span className="min-w-0 truncate">
              Added to {logTo?.meal}, {Math.round(added.kcal).toLocaleString("en-GB")} kcal
            </span>
            <button type="button" onClick={() => void undo()} className="min-h-11 shrink-0 px-3.5 font-bold">
              Undo
            </button>
          </>
        ) : null}
      </div>
    </div>
  );
}

function amountText(food: FoodSummary): string {
  const { last } = food;
  if (!last) {
    const per100 = `${Math.round(food.kcal_per_100g)} kcal per 100 g`;
    return food.brand ? `${per100} · ${food.brand}` : per100;
  }
  const amount = last.portion_label && last.portion_label !== "grams" ? last.portion_label : `${last.grams} g`;
  return `${Math.round(last.kcal).toLocaleString("en-GB")} kcal · ${amount}`;
}

function FoodRow({
  food,
  added,
  disabled,
  onSelect,
  onAddAgain,
}: {
  food: FoodSummary;
  added: boolean;
  disabled: boolean;
  onSelect: () => void;
  onAddAgain?: () => void;
}) {
  return (
    <li className="flex items-center gap-2 border-line pr-3 [&+li]:border-t">
      <button
        type="button"
        disabled={disabled}
        onClick={onSelect}
        className="press-row -ml-[18px] min-h-[68px] min-w-0 flex-1 py-3 pl-[18px] text-left"
      >
        <span className="line-clamp-2 text-[17px] font-semibold leading-tight tracking-[-0.015em] text-ink">
          {food.name}
        </span>
        <span className="mt-1 block truncate text-[15px] tabular-nums text-muted">{amountText(food)}</span>
      </button>
      {food.last && onAddAgain ? (
        <button
          type="button"
          disabled={disabled}
          onClick={onAddAgain}
          aria-label={`Add ${food.name} again`}
          className={`grid size-11 shrink-0 place-items-center rounded-full ${added ? "bg-ink text-card" : "bg-fill text-ink"}`}
        >
          <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d={added ? "m4 10.5 4 4 8-9" : "M10 4v12M4 10h12"} />
          </svg>
        </button>
      ) : null}
    </li>
  );
}
