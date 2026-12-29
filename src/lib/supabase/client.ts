import { createBrowserClient } from "@supabase/ssr";

import type { Database } from "@/types/database";
import {
  fetchWithTimeout,
  getSupabasePublicConfig,
} from "@/lib/supabase/config";

export function createClient() {
  const config = getSupabasePublicConfig();
  if (!config) {
    throw new Error("Supabase is not configured");
  }

  return createBrowserClient<Database>(config.url, config.anonKey, {
    global: { fetch: fetchWithTimeout() },
  });
}

export function tryCreateClient() {
  if (!getSupabasePublicConfig()) return null;
  return createClient();
}
