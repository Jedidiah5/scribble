"use client";

import {
  useCallback,
  useEffect,
  useMemo,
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
import { copyMealFromDate, yesterdayOf } from "@/lib/food/copy-meal";
import { sumMacros } from "@/lib/food/macros";
import { deleteFoodLog, fetchDayLogs } from "@/lib/food/save-log";
import type { FoodLogRow, FoodSummary, Meal } from "@/lib/food/types";
import { MEALS } from "@/lib/food/types";
import { getLocalFood } from "@/lib/local/catalog";
import { canUseRemoteBackend } from "@/lib/auth/app-user";
import { tryCreateClient } from "@/lib/supabase/client";
import { AddToMeal } from "./AddToMeal";
import { BarcodeScanFlow } from "./BarcodeScanFlow";
import { ConfidenceBadge } from "./ConfidenceBadge";
import { FoodSearch } from "./FoodSearch";
import { ManualFoodForm } from "./ManualFoodForm";
import { RecipeBuilder } from "./RecipeBuilder";
import { speechSupported, VoiceLog } from "./VoiceLog";
import { PaperDialog } from "@/components/ui/PaperDialog";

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
}: {
  userId: string;
  startLog?: boolean;
  targets: {
    kcal: number | null;
    protein: number | null;
    carbs: number | null;
    fat: number | null;
  };
}) {
  const [date, setDate] = useState(todayISO);
  const [logs, setLogs] = useState<FoodLogRow[]>([]);
  const [combos, setCombos] = useState<ComboSummary[]>([]);
  const [mode, setMode] = useState<Mode>(() =>
    startLog ? { kind: "search", meal: activeMealNow() } : { kind: "diary" },
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [comboMeal, setComboMeal] = useState<Meal | null>(null);
  const [comboName, setComboName] = useState("");
  const [pendingDelete, setPendingDelete] = useState<FoodLogRow | null>(null);
  const micOk = useSyncExternalStore(
    () => () => {},
    () => speechSupported(),
    () => false,
  );

  const reload = useCallback(async () => {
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
    fetchDayLogs(date).then((result) => {
      if (!alive) return;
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
      const result = await copyMealFromDate({
        fromDate: yesterdayOf(date),
        toDate: date,
        meal,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      await reload();
    });
  };

  const openComboNamer = (meal: Meal) => {
    const label = MEALS.find((m) => m.id === meal)?.label ?? meal;
    setComboMeal(meal);
    setComboName(`${label} usual`);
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
      setComboMeal(null);
      await reloadCombos();
    });
  };

  if (mode.kind === "search") {
    return (
      <Panel onBack={() => setMode({ kind: "diary" })} title="Add food">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setMode({ kind: "scan", meal: mode.meal })}
            className="min-h-11 rounded-2xl border border-black/[0.08] bg-ink px-3 font-sans text-xs font-semibold text-card"
          >
            Scan barcode
          </button>
          <button
            type="button"
            onClick={() => setMode({ kind: "recipe", meal: mode.meal })}
            className="min-h-11 rounded-2xl border border-black/[0.08] bg-card px-3 font-sans text-xs font-semibold"
          >
            Recipe builder
          </button>
          <button
            type="button"
            onClick={() => setMode({ kind: "combos", meal: mode.meal })}
            className="min-h-11 rounded-2xl border border-black/[0.08] bg-card px-3 font-sans text-xs font-semibold"
          >
            Combos
          </button>
          {micOk ? (
            <button
              type="button"
              onClick={() => setMode({ kind: "voice", meal: mode.meal })}
              className="min-h-11 rounded-2xl border border-black/[0.08] bg-card px-3 font-sans text-xs font-semibold"
            >
              Voice
            </button>
          ) : null}
        </div>
        <FoodSearch
          userId={userId}
          onCreateManual={() => setMode({ kind: "manual", meal: mode.meal })}
          onSelect={(food) => setMode({ kind: "add", meal: mode.meal, food })}
        />
      </Panel>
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
      <Panel
        onBack={() => setMode({ kind: "search", meal: mode.meal })}
        title="Voice log"
      >
        <VoiceLog
          userId={userId}
          date={date}
          meal={mode.meal}
          onBack={() => setMode({ kind: "search", meal: mode.meal })}
          onDone={async () => {
            await reload();
            setMode({ kind: "diary" });
          }}
        />
      </Panel>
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
                  className="flex min-h-11 w-full flex-col items-start rounded-2xl border border-black/[0.08] bg-card px-3 py-2 text-left shadow-[0_4px_16px_rgba(0,0,0,0.04)]"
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

  return (
    <section className="flex flex-1 flex-col gap-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-sans text-sm font-semibold uppercase tracking-widest text-muted">
            Food
          </p>
          <h1 className="mt-1 font-sans text-4xl font-semibold tracking-tight text-ink">Diary</h1>
        </div>
        <label className="block" htmlFor="diary-date">
          <span className="sr-only">Date</span>
          <input
            id="diary-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="min-h-11 rounded-2xl border border-black/[0.08] bg-card px-3"
          />
        </label>
      </header>

      <div className="rounded-2xl border border-black/[0.08] bg-fill p-4 shadow-[0_8px_30px_rgba(0,0,0,0.06)]">
        <p className="font-sans text-2xl font-semibold tracking-tight text-ink">
          {Math.round(dayTotals.kcal)}
          {targets.kcal != null ? (
            <span className="font-sans text-sm text-muted">
              {" "}
              / {targets.kcal} kcal
            </span>
          ) : null}
        </p>
        <p className="mt-1 font-sans text-sm text-muted">
          P {dayTotals.protein}
          {targets.protein != null ? ` / ${targets.protein}` : ""} · C{" "}
          {dayTotals.carbs}
          {targets.carbs != null ? ` / ${targets.carbs}` : ""} · F{" "}
          {dayTotals.fat}
          {targets.fat != null ? ` / ${targets.fat}` : ""}
        </p>
      </div>

      {error ? <p className="font-sans text-sm text-tomato">{error}</p> : null}

      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => setMode({ kind: "scan", meal: activeMealNow() })}
          className="min-h-12 rounded-full bg-ink px-2 font-sans text-xs font-semibold text-card"
        >
          Barcode Scan
        </button>
        <button
          type="button"
          onClick={() => setMode({ kind: "voice", meal: activeMealNow() })}
          className="min-h-12 rounded-full border border-black/[0.08] bg-card px-2 font-sans text-xs font-semibold"
        >
          Voice Log
        </button>
        <button
          type="button"
          onClick={() => setMode({ kind: "recipe", meal: activeMealNow() })}
          className="min-h-12 rounded-full border border-black/[0.08] bg-card px-2 font-sans text-xs font-semibold"
        >
          Recipes
        </button>
      </div>
      {!micOk ? (
        <p className="font-sans text-xs text-muted">
          Voice log needs a browser that supports speech recognition. You can
          still type a meal on the confirm screen.
        </p>
      ) : null}

      {MEALS.map((meal) => {
        const rows = byMeal[meal.id];
        const mealTotal = sumMacros(rows);
        return (
          <div
            key={meal.id}
            className="rounded-2xl border border-black/[0.08] bg-card p-4 shadow-[0_4px_16px_rgba(0,0,0,0.04)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-sans text-2xl font-semibold tracking-tight text-ink">
                {meal.label}
              </h2>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => copyYesterday(meal.id)}
                  className="min-h-11 rounded-2xl border border-black/[0.08] bg-card px-2 font-sans text-xs font-semibold"
                >
                  Same as yesterday
                </button>
                <button
                  type="button"
                  onClick={() => setMode({ kind: "search", meal: meal.id })}
                  className="min-h-11 rounded-2xl border border-black/[0.08] bg-ink px-3 font-sans text-xs font-semibold text-card"
                >
                  Add
                </button>
              </div>
            </div>
            {rows.length === 0 ? (
              <p className="mt-2 font-sans text-sm text-muted">Nothing logged.</p>
            ) : (
              <ul className="mt-3 flex flex-col gap-3">
                {rows.map((log) => (
                  <li
                    key={log.id}
                    className="rounded-2xl border border-ink/20 bg-fill p-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="flex flex-wrap items-center gap-2 font-sans text-sm font-semibold">
                          {log.foods?.name ?? "Unknown food"}
                          {log.foods ? (
                            <ConfidenceBadge confidence={log.foods.confidence} />
                          ) : null}
                        </p>
                        <p className="mt-1 font-sans text-xs text-muted">
                          {log.grams} g
                          {log.portion_label && log.portion_label !== "grams"
                            ? ` · ${log.portion_label}`
                            : ""}
                        </p>
                      </div>
                      <p className="shrink-0 font-sans text-xl font-semibold tracking-tight tabular-nums text-ink">
                        {Math.round(log.kcal)}
                        <span className="ml-1 font-sans text-xs text-muted">
                          kcal
                        </span>
                      </p>
                    </div>
                    <p className="mt-2 font-sans text-xs text-muted">
                      P {log.protein} · C {log.carbs} · F {log.fat}
                    </p>
                    <div className="mt-2 flex gap-2">
                      <button
                        type="button"
                        onClick={() => void startEdit(log)}
                        className="min-h-11 flex-1 rounded-2xl border border-black/[0.08] px-2 font-sans text-xs font-semibold"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => setPendingDelete(log)}
                        className="min-h-11 flex-1 rounded-2xl border border-black/[0.08] px-2 font-sans text-xs font-semibold text-tomato"
                      >
                        Remove
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {rows.length > 0 ? (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <p className="font-sans text-xs font-semibold text-muted">
                  Meal · {mealTotal.kcal} kcal · P {mealTotal.protein} · C{" "}
                  {mealTotal.carbs} · F {mealTotal.fat}
                </p>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => openComboNamer(meal.id)}
                  className="min-h-11 rounded-2xl border border-black/[0.08] px-2 font-sans text-xs font-semibold"
                >
                  Save as combo
                </button>
              </div>
            ) : null}
          </div>
        );
      })}

      <PaperDialog
        open={comboMeal != null}
        title="Name this combo"
        confirmLabel="Save combo"
        pending={pending}
        onCancel={() => setComboMeal(null)}
        onConfirm={saveMealAsCombo}
      >
        <label className="block" htmlFor="combo-name">
          <span className="font-sans text-sm font-semibold">Combo name</span>
          <input
            id="combo-name"
            value={comboName}
            onChange={(e) => setComboName(e.target.value)}
            className="mt-1 min-h-11 w-full rounded-2xl border border-black/[0.08] bg-fill px-3"
          />
        </label>
      </PaperDialog>

      <PaperDialog
        open={pendingDelete != null}
        title="Remove this food?"
        confirmLabel="Remove"
        tone="danger"
        pending={pending}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (!pendingDelete) return;
          const id = pendingDelete.id;
          setPendingDelete(null);
          remove(id);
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
    <section className="flex flex-1 flex-col gap-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-11 rounded-2xl border border-black/[0.08] bg-card px-3 font-sans text-sm font-semibold"
        >
          Back
        </button>
        <h1 className="font-sans text-2xl font-semibold tracking-tight text-ink">{title}</h1>
      </div>
      {children}
    </section>
  );
}
