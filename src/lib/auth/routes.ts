/** Paths that stay reachable without sign-in, including for OAuth consent screens. */
export const publicLegalPaths = ["/privacy", "/terms"] as const;

const protectedPrefixes = [
  "/today",
  "/food",
  "/train",
  "/me",
  "/onboarding",
  "/admin",
  "/steps",
] as const;

export function isPublicLegalPath(pathname: string): boolean {
  return publicLegalPaths.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

export function isProtectedPath(pathname: string): boolean {
  if (isPublicLegalPath(pathname)) return false;
  return protectedPrefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function isAuthEntryPath(pathname: string): boolean {
  return (
    pathname === "/login" ||
    pathname === "/signup" ||
    pathname.startsWith("/invite")
  );
}
