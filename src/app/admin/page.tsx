import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";

import { getServerAppUser, getServerProfile } from "@/lib/auth/app-user-server";
import { tryCreateClient } from "@/lib/supabase/server";

export const instant = false;

async function AdminContent() {
  const user = await getServerAppUser();

  if (!user) {
    redirect("/login?next=/admin");
  }

  const profile = await getServerProfile(user);

  if (!profile?.is_admin) {
    redirect("/today");
  }

  const supabase = await tryCreateClient();
  if (!supabase) {
    redirect("/today");
  }

  const { data: totals, error } = await supabase.rpc(
    "admin_daily_metrics_totals",
  );

  const row = Array.isArray(totals) ? totals[0] : totals;

  return (
    <main className="mx-auto flex min-h-full w-full max-w-lg flex-1 flex-col gap-4 px-4 py-6">
      <header>
        <p className="font-sans text-sm font-semibold uppercase tracking-widest text-muted">
          Admin
        </p>
        <h1 className="mt-1 font-sans text-4xl font-semibold tracking-tight text-ink">Metrics</h1>
        <p className="mt-1 font-sans text-sm text-muted">
          Totals only — no individual diaries.
        </p>
      </header>

      {error ? (
        <p className="font-sans text-sm text-tomato">{error.message}</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          <Stat
            label="Days rolled"
            value={Number(row?.day_count ?? 0)}
          />
          <Stat
            label="Active user-days"
            value={Number(row?.total_active_users ?? 0)}
          />
          <Stat
            label="Food logs"
            value={Number(row?.total_food_logs ?? 0)}
          />
          <Stat
            label="Workouts"
            value={Number(row?.total_workouts ?? 0)}
          />
        </div>
      )}

      <Link
        href="/today"
        className="inline-flex min-h-11 items-center justify-center rounded-2xl border border-black/[0.08] bg-card px-3 font-sans text-sm font-semibold"
      >
        Back to app
      </Link>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-black/[0.08] bg-card p-4 shadow-[0_4px_16px_rgba(0,0,0,0.04)]">
      <p className="font-sans text-xs font-semibold uppercase tracking-widest text-muted">
        {label}
      </p>
      <p className="mt-1 font-sans text-3xl font-semibold tracking-tight tabular-nums text-ink">{value}</p>
    </div>
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <p className="p-4 font-sans text-sm text-muted">Loading admin…</p>
      }
    >
      <AdminContent />
    </Suspense>
  );
}
