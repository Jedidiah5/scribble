/** Public Supabase config. Missing values mean Local Mode / no backend yet. */

export const SUPABASE_FETCH_TIMEOUT_MS = 2500;
export const SUPABASE_PROBE_TIMEOUT_MS = 1500;
const REACHABILITY_TTL_MS = 15_000;

export function getSupabasePublicConfig(): {
  url: string;
  anonKey: string;
} | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";
  if (!url || !anonKey) return null;
  return { url, anonKey };
}

export function isSupabaseConfigured(): boolean {
  return getSupabasePublicConfig() != null;
}

/** Fetch that aborts quickly so a dead Supabase URL cannot hang a page. */
export function fetchWithTimeout(
  timeoutMs = SUPABASE_FETCH_TIMEOUT_MS,
): typeof fetch {
  return async (input, init) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const parent = init?.signal;
    const onParentAbort = () => controller.abort();
    if (parent) {
      if (parent.aborted) controller.abort();
      else parent.addEventListener("abort", onParentAbort, { once: true });
    }
    try {
      return await fetch(input, { ...init, signal: controller.signal });
    } finally {
      clearTimeout(timer);
      parent?.removeEventListener("abort", onParentAbort);
    }
  };
}

type ReachabilityCache = { url: string; ok: boolean; until: number };

let reachabilityCache: ReachabilityCache | null = null;

/**
 * One short health check so middleware does not wait on GoTrue retries
 * when the self-hosted URL is down. Any HTTP response counts as reachable.
 */
export async function isSupabaseReachable(
  config = getSupabasePublicConfig(),
): Promise<boolean> {
  if (!config) return false;

  const now = Date.now();
  if (
    reachabilityCache &&
    reachabilityCache.url === config.url &&
    reachabilityCache.until > now
  ) {
    return reachabilityCache.ok;
  }

  let ok = false;
  try {
    const response = await fetchWithTimeout(SUPABASE_PROBE_TIMEOUT_MS)(
      `${config.url.replace(/\/$/, "")}/auth/v1/health`,
      {
        method: "GET",
        headers: { apikey: config.anonKey },
      },
    );
    ok = response.status > 0;
  } catch {
    ok = false;
  }

  reachabilityCache = {
    url: config.url,
    ok,
    until: now + REACHABILITY_TTL_MS,
  };
  return ok;
}

/** Test helper so unit tests do not leak cache across cases. */
export function resetSupabaseReachabilityCache() {
  reachabilityCache = null;
}
