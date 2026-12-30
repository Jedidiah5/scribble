import { isAuthRetryableFetchError, type SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/types/database";

/** `unknown` means the auth server did not answer, which is not the same as signed out. */
export type SessionCheck =
  | { status: "in"; userId: string }
  | { status: "out" }
  | { status: "unknown" };

/** Renewing an old token retries for up to 30 seconds when the server is down. */
function giveUp(ms: number): Promise<null> {
  return new Promise((resolve) => setTimeout(() => resolve(null), ms));
}

/**
 * Who is signed in. Checks the token's signature here instead of asking the auth
 * server each time. Projects on the older shared-secret keys still ask it once.
 */
export async function checkSession(
  supabase: Pick<SupabaseClient<Database>, "auth">,
  timeoutMs = 4000,
): Promise<SessionCheck> {
  try {
    const answer = await Promise.race([supabase.auth.getClaims(), giveUp(timeoutMs)]);
    if (!answer) return { status: "unknown" };
    const { data, error } = answer;
    if (data?.claims.sub) return { status: "in", userId: data.claims.sub };
    if (error && isAuthRetryableFetchError(error)) return { status: "unknown" };
    return { status: "out" };
  } catch {
    return { status: "unknown" };
  }
}
