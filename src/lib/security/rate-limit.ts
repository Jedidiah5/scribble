type Window = { start: number; count: number };

const windows = new Map<string, Window>();
const MAX_KEYS = 5000;

/**
 * True when `key` has used up its calls. Counted per server instance, so it
 * slows abuse down rather than stopping it to the exact number.
 */
export function overLimit(key: string, limit: number, windowMs = 60_000, now = Date.now()): boolean {
  const seen = windows.get(key);
  if (!seen || now - seen.start >= windowMs) {
    if (windows.size >= MAX_KEYS) {
      for (const [old, entry] of windows) {
        if (now - entry.start >= windowMs) windows.delete(old);
      }
      if (windows.size >= MAX_KEYS) windows.clear();
    }
    windows.set(key, { start: now, count: 1 });
    return false;
  }
  seen.count += 1;
  return seen.count > limit;
}

/** Who to count. Local Mode ids are made up by the browser, so those go by address. */
export function callerKey(request: Request, user: { id: string; mode: "local" | "remote" }): string {
  if (user.mode === "remote") return user.id;
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}
