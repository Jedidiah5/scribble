/** What the browser is allowed to load and talk to. Anything not listed is blocked. */
export function contentPolicy(supabaseUrl: string | undefined, preview = false): string {
  const supabase = supabaseUrl ? new URL(supabaseUrl).origin : "";
  const google = "https://accounts.google.com";
  // Vercel's comment toolbar, on previews only.
  const toolbar = preview ? "https://vercel.live" : "";
  const rules: Record<string, string[]> = {
    "default-src": ["'self'"],
    // Next.js starts pages from inline scripts. WebAssembly reads barcodes.
    "script-src": ["'self'", "'unsafe-inline'", "'wasm-unsafe-eval'", google, toolbar],
    "style-src": ["'self'", "'unsafe-inline'", google],
    "img-src": ["'self'", "data:", "blob:"],
    "font-src": ["'self'", "data:"],
    "connect-src": [
      "'self'",
      "data:",
      "blob:",
      supabase,
      supabase.replace(/^http/, "ws"),
      "https://world.openfoodfacts.org",
      "https://search.openfoodfacts.org",
      "https://cdn.jsdelivr.net",
      google,
      toolbar,
    ],
    "media-src": ["'self'", "blob:"],
    "worker-src": ["'self'", "blob:"],
    "frame-src": [google, toolbar],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
  };
  return Object.entries(rules)
    .map(([rule, sources]) => `${rule} ${sources.filter(Boolean).join(" ")}`)
    .join("; ");
}

export const securityHeaders = (supabaseUrl: string | undefined, preview: boolean) => [
  { key: "Content-Security-Policy", value: contentPolicy(supabaseUrl, preview) },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Google's sign-in window needs to report back.
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  {
    key: "Permissions-Policy",
    value: "camera=(self), microphone=(self), geolocation=(), payment=(), usb=()",
  },
];
