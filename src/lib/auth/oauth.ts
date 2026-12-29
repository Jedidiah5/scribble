import { z } from "zod";

import { safeNextPath } from "./safe-next";

export const oauthProviderSchema = z.enum(["google", "apple"]);

export type OAuthProvider = z.infer<typeof oauthProviderSchema>;

export const oauthReadyQuerySchema = z.object({
  provider: oauthProviderSchema,
});

export const oauthReadyResponseSchema = z.object({
  ready: z.boolean(),
  message: z.string().optional(),
});

export const oauthAuthorizeErrorSchema = z.object({
  code: z.union([z.number(), z.string()]).optional(),
  error_code: z.string().optional(),
  msg: z.string().optional(),
  error: z.string().optional(),
  error_description: z.string().optional(),
  message: z.string().optional(),
});

export function oauthProviderLabel(provider: OAuthProvider): string {
  return provider === "google" ? "Google" : "Apple";
}

export function oauthNotEnabledMessage(provider: OAuthProvider): string {
  return `${oauthProviderLabel(provider)} sign-in isn't switched on yet.`;
}

export function oauthStartFailedMessage(provider: OAuthProvider): string {
  return `Could not start ${oauthProviderLabel(provider)} sign-in.`;
}

export function oauthNeedsServerMessage(provider: OAuthProvider): string {
  return `${oauthProviderLabel(provider)} sign-in needs the Scribble server. Continue on this device for now.`;
}

/** App callback URL derived from the current origin (prod, preview, or localhost). */
export function oauthCallbackUrl(
  origin: string,
  next?: string | null,
): string {
  const url = new URL("/auth/callback", origin);
  const safeNext = safeNextPath(next, "");
  if (safeNext) url.searchParams.set("next", safeNext);
  return url.toString();
}

export function isOAuthProviderOffMessage(message: string | undefined): boolean {
  const value = (message ?? "").toLowerCase();
  return (
    value.includes("provider is not enabled") ||
    value.includes("unsupported provider") ||
    value.includes("missing oauth secret") ||
    value.includes("missing oauth client")
  );
}

export function oauthAuthorizeErrorText(
  payload: z.infer<typeof oauthAuthorizeErrorSchema>,
): string {
  return (
    payload.msg ??
    payload.error_description ??
    payload.message ??
    payload.error ??
    payload.error_code ??
    ""
  );
}

/**
 * Decide whether an authorize probe means the provider can start.
 * Unknown failures stay "ready" so a real sign-in can still be attempted.
 */
export function interpretOAuthAuthorizeProbe(
  provider: OAuthProvider,
  status: number,
  bodyText: string,
): { ready: true } | { ready: false; message: string } {
  if (status >= 300 && status < 400) return { ready: true };

  let parsedJson: unknown = null;
  if (bodyText.trim()) {
    try {
      parsedJson = JSON.parse(bodyText) as unknown;
    } catch {
      parsedJson = null;
    }
  }

  const parsed = oauthAuthorizeErrorSchema.safeParse(parsedJson);
  const text = parsed.success
    ? oauthAuthorizeErrorText(parsed.data)
    : bodyText;

  if (isOAuthProviderOffMessage(text)) {
    return { ready: false, message: oauthNotEnabledMessage(provider) };
  }

  return { ready: true };
}

export function loginOAuthOffPath(provider: OAuthProvider | null): string {
  if (!provider) return "/login?error=oauth-off";
  return `/login?error=oauth-off&provider=${provider}`;
}
