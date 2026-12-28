import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import {
  LOCAL_SESSION_COOKIE,
  parseLocalUserId,
} from "@/lib/auth/local-session";
import {
  fetchWithTimeout,
  getSupabasePublicConfig,
  isSupabaseReachable,
} from "@/lib/supabase/config";
import type { Database } from "@/types/database";

export type SessionUser = { id: string; mode: "local" | "remote" };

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
      supabaseResponse,
    };
  }

  const config = getSupabasePublicConfig();
  if (!config) {
    return { user: null, supabaseResponse };
  }

  if (!(await isSupabaseReachable(config))) {
    return { user: null, supabaseResponse };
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

    const {
      data: { user },
    } = await supabase.auth.getUser();

    return {
      user: user ? ({ id: user.id, mode: "remote" } satisfies SessionUser) : null,
      supabaseResponse,
    };
  } catch {
    return { user: null, supabaseResponse };
  }
}
