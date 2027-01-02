"use client";

import { useEffect } from "react";

import { canUseRemoteBackend, getAppUser } from "@/lib/auth/app-user";
import { useCountry } from "@/lib/profile/country";

const KEY = "scribble-place-saved";

/** Tells the account which country this is, once a month or when it changes. Draws nothing. */
export function PlaceRecorder() {
  const country = useCountry();
  useEffect(() => {
    if (!canUseRemoteBackend()) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const user = await getAppUser();
        if (cancelled || user?.mode !== "remote") return;
        const now = `${user.id}:${country}:${new Date().toISOString().slice(0, 7)}`;
        if (localStorage.getItem(KEY) === now) return;
        const res = await fetch("/api/me/place", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ country }),
        });
        if (res.ok) localStorage.setItem(KEY, now);
      } catch {
        // Offline or storage blocked. It tries again next time.
      }
    }, 2500);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [country]);
  return null;
}
