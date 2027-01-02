"use client";

import { Analytics } from "@vercel/analytics/next";

import { cleanUrl } from "@/lib/analytics/clean-url";

/** Counts visits with Vercel Web Analytics. It sets no cookies. */
export function VisitCounter() {
  return (
    <Analytics
      beforeSend={(event) => {
        const url = cleanUrl(event.url);
        return url ? { ...event, url } : null;
      }}
    />
  );
}
