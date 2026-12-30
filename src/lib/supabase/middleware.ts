import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import {
  LOCAL_SESSION_COOKIE,
  parseLocalUserId,
} from "@/lib/auth/local-session";
import { checkSession } from "@/lib/auth/session-check";
import {
  fetchWithTimeout,
  getSupabasePublicConfig,
} from "@/lib/supabase/config";
import type { Database } from "@/types/database";

export type SessionUser = { id: string; mode: "local" | "remote" };

/** `checked` is false when the auth server did not answer in time. */
export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const localId = parseLocalUserId(
    request.cookies.get(LOCAL_SESSION_COOKIE)?.value,
  );
  if (localId) {
    return {
      user: { id: localId, mode: "local" } satisfies SessionUser,
      checked: true,
      supabaseResponse,
    };
  }

  const config = getSupabasePublicConfig();
  if (!config) {
    return { user: null, checked: true, supabaseResponse };
  }

  try {
    const supabase = createServerClient<Database>(config.url, config.anonKey, {
      global: { fetch: fetchWithTimeout() },
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value);
          });
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) => {
            supabaseResponse.cookies.set(name, value, options);
          });
        },
      },
    });

    const session = await checkSession(supabase);

    return {
      user:
        session.status === "in"
          ? ({ id: session.userId, mode: "remote" } satisfies SessionUser)
          : null,
      checked: session.status !== "unknown",
      supabaseResponse,
    };
  } catch {
    return { user: null, checked: false, supabaseResponse };
  }
}
