import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";

import { AdminLiveMetrics } from "@/components/admin/AdminLiveMetrics";
import { AdminPlaces } from "@/components/admin/AdminPlaces";
import { loadAdminPlaces } from "@/lib/admin/load-places";
import { loadAdminLiveTotals } from "@/lib/admin/load-totals";
import { getServerAppUser, getServerProfile } from "@/lib/auth/app-user-server";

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

  const [result, places] = await Promise.all([loadAdminLiveTotals(), loadAdminPlaces()]);
  const initialUpdatedAt = new Date().toISOString();

  return (
    <main className="mx-auto flex min-h-full w-full max-w-lg flex-1 flex-col gap-4 px-4 py-6">
      <header>
        <p className="text-sm font-semibold text-muted">
          Admin
        </p>
        <h1 className="mt-1 font-sans text-4xl font-bold tracking-tight text-ink">Metrics</h1>
        <p className="mt-1 font-sans text-sm text-muted">
          Totals only — no individual diaries.
        </p>
      </header>

      <AdminLiveMetrics
        initialTotals={result.ok ? result.totals : null}
        initialError={result.ok ? null : result.error}
        initialUpdatedAt={initialUpdatedAt}
      />

      <AdminPlaces places={places} />

      <Link
        href="/today"
        className="btn-quiet inline-flex min-h-11 items-center justify-center rounded-full px-3 font-sans text-sm font-semibold"
      >
        Back to app
      </Link>
    </main>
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
