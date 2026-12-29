import {
  fetchWithTimeout,
  getSupabasePublicConfig,
} from "@/lib/supabase/config";

import {
  interpretOAuthAuthorizeProbe,
  type OAuthProvider,
} from "./oauth";

export const OAUTH_PROBE_TIMEOUT_MS = 4000;

export type OAuthReadyResult =
  | { ready: true }
  | { ready: false; message: string };

/**
 * Ask GoTrue whether this provider can start. A disabled provider answers
 * with JSON instead of redirecting, which the browser would otherwise show raw.
 */
export async function probeOAuthProvider(
  provider: OAuthProvider,
  config = getSupabasePublicConfig(),
): Promise<OAuthReadyResult> {
  if (!config) {
    return {
      ready: false,
      message: `${provider === "google" ? "Google" : "Apple"} sign-in needs the Scribble server. Continue on this device for now.`,
    };
  }

  const authorizeUrl = `${config.url.replace(/\/$/, "")}/auth/v1/authorize?provider=${provider}`;

  try {
    const response = await fetchWithTimeout(OAUTH_PROBE_TIMEOUT_MS)(
      authorizeUrl,
      {
        method: "GET",
        redirect: "manual",
        headers: { apikey: config.anonKey },
      },
    );
    const bodyText = await response.text();
    return interpretOAuthAuthorizeProbe(provider, response.status, bodyText);
  } catch {
    return {
      ready: false,
      message: "Could not reach Scribble's server. Check your connection, or continue on this device.",
    };
  }
}
