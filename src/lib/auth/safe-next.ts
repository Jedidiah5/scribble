/** Allow only same-origin relative paths. */
export function safeNextPath(
  next: string | null | undefined,
  fallback = "/today",
): string {
  if (!next) return fallback;
  if (!next.startsWith("/") || next.startsWith("//")) return fallback;
  if (next.includes("://")) return fallback;
  return next;
}
