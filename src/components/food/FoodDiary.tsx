"use client";

import dynamic from "next/dynamic";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
} from "react";

import {
  listCombos,
  logCombo,
  saveComboFromMealLogs,
  type ComboSummary,
} from "@/lib/food/combos";
import { activeMealNow } from "@/lib/food/active-meal";
import { copyMeal, yesterdayOf } from "@/lib/food/copy-meal";
import { sumMacros } from "@/lib/food/macros";
import {
  deleteFoodLog,
  fetchDayLogs,
  fetchSavedDayLogs,
  withSavedChanges,
} from "@/lib/food/save-log";
import type { FoodLogRow, FoodSummary, Meal } from "@/lib/food/types";
import { MEALS } from "@/lib/food/types";
import { getLocalFood } from "@/lib/local/catalog";
import { canUseRemoteBackend } from "@/lib/auth/app-user";
import { tryCreateClient } from "@/lib/supabase/client";
import { AddToMeal } from "./AddToMeal";
import { ConfidenceBadge } from "./ConfidenceBadge";
import { FoodSearch } from "./FoodSearch";
import { ManualFoodForm } from "./ManualFoodForm";
import { MealHeader } from "./MealHeader";
import { RecipeBuilder } from "./RecipeBuilder";
import { speechSupported, VoiceLog } from "./VoiceLog";
import { BackButton } from "@/components/ui/BackButton";
import { CountUp } from "@/components/ui/CountUp";
import { PageTitle } from "@/components/ui/PageTitle";
import { PaperDialog } from "@/components/ui/PaperDialog";
import { MacroBars } from "@/components/today/MacroBars";
import { useTabHome } from "@/lib/ui/tab-home";

const BarcodeScanFlow = dynamic(
  () => import("./BarcodeScanFlow").then((mod) => mod.BarcodeScanFlow),
  { ssr: false, loading: () => <div className="skeleton aspect-[3/4] w-full" /> },
);

const SCAN_ICON = <path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16M8.5 8.5v7M12 8.5v7M15.5 8.5v7" />;

const VOICE_ICON = <path d="M12 3.5a2.7 2.7 0 0 1 2.7 2.7v5a2.7 2.7 0 0 1-5.4 0v-5A2.7 2.7 0 0 1 12 3.5ZM6 11.5a6 6 0 0 0 12 0M12 17.5v3" />;

const RECIPE_ICON = <path d="M6 4h10.5A1.5 1.5 0 0 1 18 5.5V20H7.5A1.5 1.5 0 0 1 6 18.5V4ZM9.5 8.5h5M9.5 12h5" />;

type Mode =
  | { kind: "diary" }
  | { kind: "search"; meal: Meal }
  | { kind: "manual"; meal: Meal }
  | { kind: "scan"; meal: Meal }
  | { kind: "recipe"; meal: Meal }
  | { kind: "combos"; meal: Meal }
  | { kind: "voice"; meal: Meal }
  | {
      kind: "add";
      meal: Meal;
      food: FoodSummary;
      editing?: {
        id: string;
        grams: number;
        meal: Meal;
        portionLabel: string | null;
      };
    };

function todayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function FoodDiary({
  userId,
  targets,
  startLog = false,
  startDate,
  startFind,
  gaining,
}: {
  userId: string;
  startLog?: boolean;
  /** Opens the diary on this day instead of today. */
  startDate?: string;
  /** Fills the first search, for links to one food. */
  startFind?: string;
  /** Eating past the target is fine when the goal is to gain. */
  gaining: boolean;
  targets: {
    kcal: number | null;
    protein: number | null;
    carbs: number | null;
    fat: number | null;
  };
}) {
  const [date, setDate] = useState(() => startDate ?? todayISO());
  const dayBefore = useRef<ReturnType<typeof fetchDayLogs> | null>(null);
  /** The day it was when the app was last looked at. */
  const seenToday = useRef(todayISO());
  const [logs, setLogs] = useState<FoodLogRow[]>([]);
  const logsRef = useRef<FoodLogRow[]>(logs);
  useEffect(() => {
    logsRef.current = logs;
  }, [logs]);
  const [combos, setCombos] = useState<ComboSummary[]>([]);
  const [mode, setMode] = useState<Mode>(() =>
    startLog ? { kind: "search", meal: activeMealNow() } : { kind: "diary" },
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [comboMeal, setComboMeal] = useState<Meal | null>(null);
  const [comboName, setComboName] = useState("");
  const [pendingDelete, setPendingDelete] = useState<FoodLogRow | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [comboOpen, setComboOpen] = useState(false);
  const micOk = useSyncExternalStore(
    () => () => {},
    () => speechSupported(),
    () => false,
  );

  const reload = useCallback(async () => {
    // Show what was just saved, then check with the server.
    const shown = await withSavedChanges(logsRef.current, date);
    setLogs(shown);
    const result = await fetchDayLogs(date);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError(null);
    setLogs(result.logs);
  }, [date]);

  const reloadCombos = useCallback(async () => {
    try {
      setCombos(await listCombos());
    } catch {
      setCombos([]);
    }
  }, []);

  useEffect(() => {
    let alive = true;
    let fresh = false;
    void fetchSavedDayLogs(date).then((saved) => {
      if (alive && !fresh && saved.length > 0) setLogs(saved);
    });
    // Fetched early so "Same as yesterday" is instant.
    dayBefore.current = fetchDayLogs(yesterdayOf(date));
    dayBefore.current.catch(() => {
      dayBefore.current = null;
    });
    fetchDayLogs(date).then((result) => {
      if (!alive) return;
      fresh = true;
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setError(null);
      setLogs(result.logs);
    });
    return () => {
      alive = false;
    };
  }, [date]);

  useEffect(() => {
    let alive = true;
    listCombos()
      .then((rows) => {
        if (alive) setCombos(rows);
      })
      .catch(() => {
        if (alive) setCombos([]);
      });
    return () => {
      alive = false;
    };
  }, []);

  useTabHome("/food", () => {
    setDate(todayISO());
    setMode({ kind: "diary" });
  });

  // Left open overnight, "today" must not still mean yesterday.
  useEffect(() => {
    const onVisible = () => {
      const now = todayISO();
      const before = seenToday.current;
      if (document.visibilityState !== "visible" || now === before) return;
      seenToday.current = now;
      setDate((shown) => (shown === before ? now : shown));
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  // Adding food has its own header, so the logo makes room.
  const bare = mode.kind === "search";
  useEffect(() => {
    if (!bare) return;
    document.body.dataset.bare = "true";
    return () => {
      delete document.body.dataset.bare;
    };
  }, [bare]);

  // Each screen in this flow starts at its own top.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [mode.kind]);

  const dayTotals = useMemo(() => sumMacros(logs), [logs]);

  const byMeal = useMemo(() => {
    const map: Record<Meal, FoodLogRow[]> = {
      breakfast: [],
      lunch: [],
      dinner: [],
      snack: [],
    };
    for (const log of logs) {
      map[log.meal].push(log);
    }
    return map;
  }, [logs]);

  const startEdit = async (log: FoodLogRow) => {
    if (!log.food_id) {
      setError("This entry has no linked food to edit.");
      return;
    }
    let data: FoodSummary | null = null;
    if (!canUseRemoteBackend()) {
      data = await getLocalFood(log.food_id);
    } else {
      const supabase = tryCreateClient();
      if (supabase) {
        const loaded = await supabase
          .from("foods")
          .select(
            "id, name, brand, aliases, region, source, confidence, kcal_per_100g, protein_per_100g, carbs_per_100g, fat_per_100g, fibre_per_100g, is_recipe",
          )
          .eq("id", log.food_id)
          .maybeSingle();
        if (loaded.error || !loaded.data) {
          setError(loaded.error?.message ?? "Food not found");
          return;
        }
        data = {
          id: loaded.data.id,
          name: loaded.data.name,
          brand: loaded.data.brand,
          aliases: loaded.data.aliases ?? [],
          region: loaded.data.region,
          source: loaded.data.source,
          confidence: loaded.data.confidence as FoodSummary["confidence"],
          kcal_per_100g: Number(loaded.data.kcal_per_100g),
          protein_per_100g: Number(loaded.data.protein_per_100g),
          carbs_per_100g: Number(loaded.data.carbs_per_100g),
          fat_per_100g: Number(loaded.data.fat_per_100g),
          fibre_per_100g: Number(loaded.data.fibre_per_100g),
          is_recipe: loaded.data.is_recipe,
        };
      }
    }
    if (!data) {
      setError("Food not found");
      return;
    }
    setMode({
      kind: "add",
      meal: log.meal,
      food: {
        id: data.id,
        name: data.name,
        brand: data.brand,
        aliases: data.aliases ?? [],
        region: data.region,
        source: data.source,
        confidence: data.confidence as FoodSummary["confidence"],
        kcal_per_100g: Number(data.kcal_per_100g),
        protein_per_100g: Number(data.protein_per_100g),
        carbs_per_100g: Number(data.carbs_per_100g),
        fat_per_100g: Number(data.fat_per_100g),
        fibre_per_100g: Number(data.fibre_per_100g),
        is_recipe: data.is_recipe,
      },
      editing: {
        id: log.id,
        grams: log.grams,
        meal: log.meal,
        portionLabel: log.portion_label,
      },
    });
  };

  const remove = (id: string) => {
    startTransition(async () => {
      const result = await deleteFoodLog(id);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      await reload();
    });
  };

  const copyYesterday = (meal: Meal) => {
    startTransition(async () => {
      const result = await copyMeal({
        source: dayBefore.current ?? fetchDayLogs(yesterdayOf(date)),
        toDate: date,
        meal,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      // Not waited for, so the next meal can be tapped straight away.
      void reload();
    });
  };

  const openComboNamer = (meal: Meal) => {
    const label = MEALS.find((m) => m.id === meal)?.label ?? meal;
    setComboMeal(meal);
    setComboName(`${label} usual`);
    setComboOpen(true);
  };

  const saveMealAsCombo = () => {
    if (!comboMeal || !comboName.trim()) return;
    const meal = comboMeal;
    startTransition(async () => {
      const result = await saveComboFromMealLogs({
        name: comboName.trim(),
        date,
        meal,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setComboOpen(false);
      await reloadCombos();
    });
  };

  if (mode.kind === "search") {
    return (
      <section key="search" className="push-in flex flex-1 flex-col gap-3.5 pt-[max(0.5rem,env(safe-area-inset-top))]">
        <MealHeader
          meal={mode.meal}
          onBack={() => setMode({ kind: "diary" })}
          onMeal={(meal) => setMode({ kind: "search", meal })}
        />
        <FoodSearch
          userId={userId}
          logTo={{ date, meal: mode.meal, onChange: () => void reload() }}
          startQuery={startFind}
          onCreateManual={() => setMode({ kind: "manual", meal: mode.meal })}
          onSelect={(food) => setMode({ kind: "add", meal: mode.meal, food })}
        >
          <div className="grid grid-cols-4 gap-2">
            <QuickAction label="Scan" onClick={() => setMode({ kind: "scan", meal: mode.meal })}>
              {SCAN_ICON}
            </QuickAction>
            <QuickAction label={micOk ? "Voice" : "Type"} onClick={() => setMode({ kind: "voice", meal: mode.meal })}>
              {VOICE_ICON}
            </QuickAction>
            <QuickAction label="Recipe" onClick={() => setMode({ kind: "recipe", meal: mode.meal })}>
              {RECIPE_ICON}
            </QuickAction>
            <QuickAction label="Combos" onClick={() => setMode({ kind: "combos", meal: mode.meal })}>
              <path d="m12 3.5 8.5 4.3-8.5 4.3-8.5-4.3zM3.5 12.2l8.5 4.3 8.5-4.3M3.5 16.500l8.5 4.3 8.5-4.3" />
            </QuickAction>
          </div>
        </FoodSearch>
      </section>
    );
  }

  if (mode.kind === "scan") {
    return (
      <Panel
        onBack={() => setMode({ kind: "search", meal: mode.meal })}
        title="Scan barcode"
      >
        <BarcodeScanFlow
          onCancel={() => setMode({ kind: "search", meal: mode.meal })}
          onFood={(food) => setMode({ kind: "add", meal: mode.meal, food })}
        />
      </Panel>
    );
  }

  if (mode.kind === "manual") {
    return (
      <Panel
        onBack={() => setMode({ kind: "search", meal: mode.meal })}
        title="Custom food"
      >
        <ManualFoodForm
          onCancel={() => setMode({ kind: "search", meal: mode.meal })}
          onSaved={(food) => setMode({ kind: "add", meal: mode.meal, food })}
        />
      </Panel>
    );
  }

  if (mode.kind === "recipe") {
    return (
      <Panel
        onBack={() => setMode({ kind: "search", meal: mode.meal })}
        title="Recipe"
      >
        <RecipeBuilder
          userId={userId}
          onCancel={() => setMode({ kind: "search", meal: mode.meal })}
          onSaved={(food) => setMode({ kind: "add", meal: mode.meal, food })}
        />
      </Panel>
    );
  }

  if (mode.kind === "voice") {
    return (
      <VoiceLog
        userId={userId}
        date={date}
        meal={mode.meal}
        onMeal={(meal) => setMode({ kind: "voice", meal })}
        onBack={() => setMode({ kind: "search", meal: mode.meal })}
        onDone={async () => {
          await reload();
          setMode({ kind: "diary" });
        }}
      />
    );
  }

  if (mode.kind === "combos") {
    return (
      <Panel
        onBack={() => setMode({ kind: "search", meal: mode.meal })}
        title="Combos"
      >
        {combos.length === 0 ? (
          <p className="font-sans text-sm text-muted">
            No saved combos yet. Log a meal, then use “Save as combo”.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {combos.map((combo) => (
              <li key={combo.id}>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => {
                    startTransition(async () => {
                      const result = await logCombo({
                        comboId: combo.id,
                        date,
                        meal: mode.meal,
                      });
                      if (!result.ok) {
                        setError(result.error);
                        return;
                      }
                      setMode({ kind: "diary" });
                      await reload();
                    });
                  }}
                  className="flex min-h-11 w-full flex-col items-start surface-inset rounded-2xl px-3 py-2 text-left"
                >
                  <span className="font-sans text-sm font-semibold">
                    {combo.name}
                  </span>
                  <span className="font-sans text-xs text-muted">
                    {combo.items
                      .map((i) => i.foods?.name ?? "food")
                      .join(" + ")}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {error ? <p className="font-sans text-sm text-tomato">{error}</p> : null}
      </Panel>
    );
  }

  if (mode.kind === "add") {
    return (
      <Panel
        onBack={() =>
          setMode(
            mode.editing
              ? { kind: "diary" }
              : { kind: "search", meal: mode.meal },
          )
        }
        title={mode.editing ? "Edit entry" : "Log food"}
      >
        <AddToMeal
          food={mode.food}
          date={date}
          defaultMeal={mode.meal}
          editing={mode.editing}
          onCancel={() => setMode({ kind: "diary" })}
          onSaved={async () => {
            setMode({ kind: "diary" });
            await reload();
          }}
        />
      </Panel>
    );
  }

  const kcalPct =
    targets.kcal != null && targets.kcal > 0
      ? Math.min(100, (dayTotals.kcal / targets.kcal) * 100)
      : 0;

  return (
    <section className="stagger flex flex-1 flex-col gap-4">
      <PageTitle
        aside={
          <label htmlFor="diary-date">
            <span className="sr-only">Date</span>
            <input
              id="diary-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="field min-h-11 rounded-full px-4 !text-sm font-medium"
            />
          </label>
        }
      >
        Food
      </PageTitle>

      <div className="surface p-5">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-4xl font-bold tracking-[-0.04em] tabular-nums text-ink">
            <CountUp value={dayTotals.kcal} />
          </p>
          <p className="text-[15px] tabular-nums text-muted">
            {targets.kcal != null
              ? `of ${targets.kcal.toLocaleString("en-GB")} kcal`
              : "kcal"}
          </p>
        </div>
        <div className="mt-3 mb-5 h-2.5 overflow-hidden rounded-full bg-fill">
          <div
            className="meter-fill"
            style={{
              width: `${kcalPct}%`,
              backgroundColor:
                !gaining && targets.kcal != null && dayTotals.kcal > targets.kcal
                  ? "var(--tomato)"
                  : "var(--ink)",
            }}
          />
        </div>
        <MacroBars
          gaining={gaining}
          eaten={dayTotals}
          targets={{
            protein: targets.protein ?? 0,
            carbs: targets.carbs ?? 0,
            fat: targets.fat ?? 0,
          }}
        />
      </div>

      {error ? <p className="text-sm text-tomato">{error}</p> : null}

      <div className="grid grid-cols-3 gap-3">
        <QuickAction
          label="Scan"
          onClick={() => setMode({ kind: "scan", meal: activeMealNow() })}
        >
          {SCAN_ICON}
        </QuickAction>
        <QuickAction
          label={micOk ? "Voice" : "Quick type"}
          onClick={() => setMode({ kind: "voice", meal: activeMealNow() })}
        >
          {VOICE_ICON}
        </QuickAction>
        <QuickAction
          label="Recipe"
          onClick={() => setMode({ kind: "recipe", meal: activeMealNow() })}
        >
          {RECIPE_ICON}
        </QuickAction>
      </div>

      {MEALS.map((meal) => {
        const rows = byMeal[meal.id];
        const mealTotal = sumMacros(rows);
        return (
          <div key={meal.id} className="surface px-5 py-3">
            <div className="flex min-h-12 items-center justify-between gap-3">
              <h2 className="text-xl font-bold tracking-tight text-ink">
                {meal.label}
              </h2>
              <div className="flex items-center gap-3">
                {rows.length > 0 ? (
                  <p className="text-[15px] tabular-nums text-muted">
                    {Math.round(mealTotal.kcal)} kcal
                  </p>
                ) : (
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => copyYesterday(meal.id)}
                    className="min-h-11 px-1 text-sm font-medium text-muted"
                  >
                    Same as yesterday
                  </button>
                )}
                <button
                  type="button"
                  aria-label={`Add to ${meal.label}`}
                  onClick={() => setMode({ kind: "search", meal: meal.id })}
                  className="grid size-11 place-items-center rounded-full bg-ink text-card"
                >
                  <svg
                    viewBox="0 0 18 18"
                    width="18"
                    height="18"
                    aria-hidden="true"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  >
                    <path d="M9 3v12M3 9h12" />
                  </svg>
                </button>
              </div>
            </div>

            {rows.length > 0 ? (
              <>
                <ul className="mt-1 divide-y divide-line border-t border-line">
                  {rows.map((log) => (
                    <li key={log.id} className="rise flex items-center">
                      <button
                        type="button"
                        aria-label={`Edit ${log.foods?.name ?? "entry"}`}
                        onClick={() => void startEdit(log)}
                        className="press-row -ml-2 flex min-w-0 flex-1 items-center justify-between gap-3 rounded-2xl px-2 py-3 text-left"
                      >
                        <span className="min-w-0">
                          <span className="flex flex-wrap items-center gap-2 text-[15px] font-semibold text-ink">
                            {log.foods?.name ?? "Unknown food"}
                            {log.foods ? (
                              <ConfidenceBadge confidence={log.foods.confidence} />
                            ) : null}
                          </span>
                          <span className="mt-0.5 block text-[13px] tabular-nums text-muted">
                            {log.portion_label && log.portion_label !== "grams"
                              ? `${log.portion_label}, `
                              : ""}
                            {log.grams} g · P {log.protein} C {log.carbs} F{" "}
                            {log.fat}
                          </span>
                        </span>
                        <span className="shrink-0 text-[17px] font-semibold tabular-nums text-ink">
                          {Math.round(log.kcal)}
                        </span>
                      </button>
                      <button
                        type="button"
                        disabled={pending}
                        aria-label={`Remove ${log.foods?.name ?? "entry"}`}
                        onClick={() => {
                          setPendingDelete(log);
                          setDeleteOpen(true);
                        }}
                        className="-mr-3 grid size-11 shrink-0 place-items-center text-muted"
                      >
                        <svg
                          viewBox="0 0 14 14"
                          width="13"
                          height="13"
                          aria-hidden="true"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                        >
                          <path d="m2 2 10 10M12 2 2 12" />
                        </svg>
                      </button>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => openComboNamer(meal.id)}
                  className="min-h-11 text-sm font-medium text-muted"
                >
                  Save as combo
                </button>
              </>
            ) : null}
          </div>
        );
      })}

      <PaperDialog
        open={comboOpen}
        title="Name this combo"
        confirmLabel="Save combo"
        pending={pending}
        onCancel={() => setComboOpen(false)}
        onConfirm={saveMealAsCombo}
      >
        <label className="block" htmlFor="combo-name">
          <span className="font-sans text-sm font-semibold">Combo name</span>
          <input
            id="combo-name"
            value={comboName}
            onChange={(e) => setComboName(e.target.value)}
            className="field mt-1 min-h-11 w-full rounded-2xl px-3"
          />
        </label>
      </PaperDialog>

      <PaperDialog
        open={deleteOpen}
        title="Remove this food?"
        confirmLabel="Remove"
        tone="danger"
        pending={pending}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={() => {
          if (!pendingDelete) return;
          setDeleteOpen(false);
          remove(pendingDelete.id);
        }}
      >
        <p>
          {pendingDelete?.foods?.name ?? "This entry"} will leave today&apos;s
          diary. You can log it again later.
        </p>
      </PaperDialog>
    </section>
  );
}

function QuickAction({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="btn-quiet flex min-h-20 flex-col items-center justify-center gap-1.5 rounded-[1.5rem] text-sm font-semibold"
    >
      <svg
        viewBox="0 0 24 24"
        width="24"
        height="24"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {children}
      </svg>
      {label}
    </button>
  );
}

function Panel({
  title,
  onBack,
  children,
}: {
  title: string;
  onBack: () => void;
  children: React.ReactNode;
}) {
  return (
    <section key={title} className="push-in flex flex-1 flex-col gap-4">
      <div className="flex items-center gap-3">
        <BackButton onClick={onBack} />
        <h1 className="text-[28px] font-bold tracking-[-0.03em] text-ink">
          {title}
        </h1>
      </div>
      {children}
    </section>
  );
}
