import "server-only";

import { getServerAppUser, getServerProfile } from "@/lib/auth/app-user-server";
import { tryCreateClient } from "@/lib/supabase/server";

import { parseAdminLiveTotals, type AdminLiveTotals } from "./totals";

export type AdminTotalsLoad =
  | { ok: true; totals: AdminLiveTotals }
  | { ok: false; status: 401 | 403 | 500 | 503; error: string };

export async function loadAdminLiveTotals(): Promise<AdminTotalsLoad> {
  const user = await getServerAppUser();
  if (!user || user.mode !== "remote") {
    return { ok: false, status: 401, error: "Unauthorized" };
  }

  const profile = await getServerProfile(user);
  if (!profile?.is_admin) {
    return { ok: false, status: 403, error: "Forbidden" };
  }

  const supabase = await tryCreateClient();
  if (!supabase) {
    return { ok: false, status: 503, error: "Supabase is not configured" };
  }

  const { data, error } = await supabase.rpc("admin_live_totals");
  if (error) {
    console.error("Admin totals failed", error.message);
    return { ok: false, status: 500, error: "Could not load the totals" };
  }

  try {
    return { ok: true, totals: parseAdminLiveTotals(data) };
  } catch {
    return { ok: false, status: 500, error: "Admin totals were invalid" };
  }
}
