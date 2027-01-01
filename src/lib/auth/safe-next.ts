const HERE = "https://scribble.invalid";

/**
 * Allow only paths on this site. The browser's own URL rules decide, because
 * it reads "/\evil.example" and "/<tab>/evil.example" as another site.
 */
export function safeNextPath(
  next: string | null | undefined,
  fallback = "/today",
): string {
  if (!next || !next.startsWith("/") || next.includes("://")) return fallback;
  try {
    const url = new URL(next, HERE);
    if (url.origin !== HERE || url.pathname.startsWith("//")) return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}
