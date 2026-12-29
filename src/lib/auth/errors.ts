export type AuthErrorLike = {
  message?: string;
  status?: number;
  code?: string;
  name?: string;
};

function lower(value: string | undefined): string {
  return (value ?? "").toLowerCase();
}

/** Map Supabase / network failures to honest, friendly copy. */
export function friendlyAuthError(
  error: AuthErrorLike | null | undefined,
  fallback = "Something went wrong. Try again.",
): string {
  if (!error) return fallback;

  const message = lower(error.message);
  const code = lower(error.code);
  const name = lower(error.name);
  const status = error.status;

  if (
    name === "aborterror" ||
    message.includes("failed to fetch") ||
    message.includes("network") ||
    message.includes("fetch failed") ||
    message.includes("aborted") ||
    message.includes("timeout")
  ) {
    return "Could not reach Scribble's server. Check your connection, or continue on this device.";
  }

  if (
    status === 429 ||
    code.includes("rate") ||
    message.includes("rate limit") ||
    message.includes("too many") ||
    message.includes("over_request")
  ) {
    return "Too many attempts. Wait a minute and try again.";
  }

  if (
    code === "invalid_credentials" ||
    message.includes("invalid login") ||
    message.includes("invalid credentials")
  ) {
    return "That email or password is wrong.";
  }

  if (
    code === "email_not_confirmed" ||
    message.includes("email not confirmed")
  ) {
    return "Confirm your email first. Check your inbox for the link.";
  }

  if (
    code === "user_already_exists" ||
    message.includes("already registered") ||
    message.includes("already been registered") ||
    message.includes("user already exists")
  ) {
    return "That email already has an account. Sign in instead.";
  }

  if (
    code === "weak_password" ||
    message.includes("password should be") ||
    message.includes("weak password") ||
    message.includes("at least")
  ) {
    return "Choose a stronger password with at least 8 characters.";
  }

  if (message.includes("signup is disabled") || message.includes("signups not allowed")) {
    return "New accounts are turned off on the server. Ask Jedidiah to enable sign-ups.";
  }

  if (
    message.includes("provider is not enabled") ||
    message.includes("unsupported provider") ||
    message.includes("missing oauth secret") ||
    message.includes("missing oauth client")
  ) {
    if (message.includes("apple")) {
      return "Apple sign-in isn't switched on yet.";
    }
    if (message.includes("google")) {
      return "Google sign-in isn't switched on yet.";
    }
    return "That sign-in isn't switched on yet.";
  }

  if (error.message?.trim()) {
    return error.message;
  }

  return fallback;
}

export function isNetworkAuthError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as AuthErrorLike;
  const message = lower(err.message);
  const name = lower(err.name);
  return (
    name === "aborterror" ||
    message.includes("failed to fetch") ||
    message.includes("network") ||
    message.includes("fetch failed") ||
    message.includes("aborted")
  );
}
