"use client";

import { useEffect } from "react";

import { getAppUser } from "@/lib/auth/app-user";
import { flushOutbox, syncAll } from "@/lib/db/sync";
import { ensureLocalExercises, ensureLocalFoods } from "@/lib/local/catalog";

/**
 * Flushes the Dexie outbox when we come online / gain visibility,
 * and pulls recent remote rows (last-write-wins into IndexedDB).
 */
export function SyncBootstrap() {
  useEffect(() => {
    let alive = true;

    async function run() {
      if (!alive) return;
      try {
        await Promise.all([ensureLocalFoods(), ensureLocalExercises()]);
        const user = await getAppUser();
        if (!user || user.mode === "local") {
          await flushOutbox();
          return;
        }
        await syncAll(user.id);
      } catch {
        // Offline or transient — next online event retries
      }
    }

    void run();

    const onOnline = () => {
      void run();
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") void run();
    };

    window.addEventListener("online", onOnline);
    document.addEventListener("visibilitychange", onVisible);
    const interval = window.setInterval(() => {
      void flushOutbox();
    }, 30_000);

    return () => {
      alive = false;
      window.removeEventListener("online", onOnline);
      document.removeEventListener("visibilitychange", onVisible);
      window.clearInterval(interval);
    };
  }, []);

  return null;
}
