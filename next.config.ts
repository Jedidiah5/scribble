import type { NextConfig } from "next";

import { securityHeaders } from "./src/lib/security/headers";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  ...(process.env.NODE_ENV === "production" && {
    headers: async () => [
      {
        source: "/(.*)",
        headers: securityHeaders(
          process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || undefined,
          process.env.VERCEL_ENV === "preview",
        ),
      },
    ],
  }),
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
