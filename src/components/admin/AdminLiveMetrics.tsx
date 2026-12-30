"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { CountUp } from "@/components/ui/CountUp";
import {
  ADMIN_TOTALS_POLL_MS,
  adminLiveTotalsResponseSchema,
  type AdminLiveTotals,
} from "@/lib/admin/totals";

const STATS: { key: keyof AdminLiveTotals; label: string }[] = [
  { key: "total_signups", label: "Accounts" },
  { key: "signups_today", label: "Sign-ups today" },
  { key: "active_users_today", label: "Active today" },
  { key: "active_users_7d", label: "Active last 7 days" },
  { key: "total_food_logs", label: "Food logs" },
  { key: "food_logs_today", label: "Food logs today" },
  { key: "total_workouts", label: "Workouts" },
  { key: "workouts_today", label: "Workouts today" },
];

function formatUpdatedAt(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "just now";
  return date.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function AdminLiveMetrics({
  initialTotals,
  initialError,
  initialUpdatedAt,
}: {
  initialTotals: AdminLiveTotals | null;
  initialError: string | null;
  initialUpdatedAt: string;
}) {
  const [totals, setTotals] = useState(initialTotals);
  const [error, setError] = useState(initialError);
  const [updatedAt, setUpdatedAt] = useState(initialUpdatedAt);
  const inFlight = useRef(false);

  const refresh = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      const response = await fetch("/api/admin/totals", {
        cache: "no-store",
        credentials: "same-origin",
      });
      const body: unknown = await response.json();
      if (!response.ok) {
        const message =
          body &&
          typeof body === "object" &&
          "error" in body &&
          typeof body.error === "string"
            ? body.error
            : "Could not refresh metrics";
        setError(message);
        return;
      }
      const parsed = adminLiveTotalsResponseSchema.parse(body);
      setTotals({
        total_signups: parsed.total_signups,
        signups_today: parsed.signups_today,
        active_users_today: parsed.active_users_today,
        active_users_7d: parsed.active_users_7d,
        total_food_logs: parsed.total_food_logs,
        food_logs_today: parsed.food_logs_today,
        total_workouts: parsed.total_workouts,
        workouts_today: parsed.workouts_today,
      });
      setUpdatedAt(parsed.updated_at);
      setError(null);
    } catch {
      setError("Could not refresh metrics");
    } finally {
      inFlight.current = false;
    }
  }, []);

  useEffect(() => {
    let timer: number | undefined;

    const stop = () => {
      if (timer !== undefined) {
        window.clearInterval(timer);
        timer = undefined;
      }
    };

    const start = () => {
      stop();
      if (document.visibilityState === "hidden") return;
      timer = window.setInterval(() => {
        void refresh();
      }, ADMIN_TOTALS_POLL_MS);
    };

    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void refresh();
        start();
      } else {
        stop();
      }
    };

    const onFocus = () => {
      if (document.visibilityState === "visible") {
        void refresh();
      }
    };

    start();
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("focus", onFocus);

    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("focus", onFocus);
    };
  }, [refresh]);

  return (
    <div className="flex flex-col gap-3">
      <p className="font-sans text-sm text-muted" aria-live="polite">
        Updated {formatUpdatedAt(updatedAt)}
        <span className="sr-only">. Totals refresh while this tab is open.</span>
      </p>

      {error ? (
        <p className="font-sans text-sm text-tomato">{error}</p>
      ) : null}

      {totals ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {STATS.map((stat) => (
            <div key={stat.key} className="surface p-4">
              <p className="text-sm font-semibold text-muted">{stat.label}</p>
              <p className="mt-1 font-sans text-3xl font-bold tracking-tight tabular-nums text-ink">
                <CountUp value={totals[stat.key]} />
              </p>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
