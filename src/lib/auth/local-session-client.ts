"use client";

import { getDb } from "@/lib/db/dexie";
import { randomUUID } from "@/lib/id";
import {
  EMPTY_LOCAL_PROFILE,
  LAST_DAY_KEY,
  LOCAL_PROFILE_COOKIE,
  LOCAL_SESSION_COOKIE,
  localCookieOptions,
  parseLocalProfile,
  parseLocalUserId,
  serializeLocalProfile,
  type LocalProfile,
} from "./local-session";

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const parts = document.cookie.split("; ");
  for (const part of parts) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    if (part.slice(0, eq) === name) return part.slice(eq + 1);
  }
  return null;
}

function writeCookie(name: string, value: string, maxAge: number) {
  const opts = localCookieOptions(maxAge);
  document.cookie = `${name}=${value}; Path=${opts.path}; Max-Age=${opts.maxAge}; SameSite=${opts.sameSite}`;
}

function clearCookie(name: string) {
  document.cookie = `${name}=; Path=/; Max-Age=0; SameSite=Lax`;
}

export function readLocalUserId(): string | null {
  return parseLocalUserId(readCookie(LOCAL_SESSION_COOKIE));
}

export function isLocalModeActive(): boolean {
  return readLocalUserId() != null;
}

export function readLocalProfileCookie(): LocalProfile | null {
  return parseLocalProfile(readCookie(LOCAL_PROFILE_COOKIE));
}

export async function readLocalProfile(): Promise<LocalProfile> {
  const userId = readLocalUserId();
  if (userId) {
    try {
      const row = await getDb().localProfiles.get(userId);
      if (row) return row.profile;
    } catch {
      // IndexedDB may be unavailable; fall back to the cookie.
    }
  }
  return readLocalProfileCookie() ?? EMPTY_LOCAL_PROFILE;
}

export async function writeLocalProfile(profile: LocalProfile): Promise<void> {
  const userId = readLocalUserId();
  writeCookie(LOCAL_PROFILE_COOKIE, serializeLocalProfile(profile), 60 * 60 * 24 * 365);
  if (!userId) return;
  try {
    await getDb().localProfiles.put({
      userId,
      profile,
      updatedAt: new Date().toISOString(),
    });
  } catch {
    // Cookie still lets middleware and server pages continue.
  }
}

export async function startLocalSession(): Promise<string> {
  const existing = readLocalUserId();
  const userId = existing ?? randomUUID();
  writeCookie(LOCAL_SESSION_COOKIE, userId, 60 * 60 * 24 * 365);
  const profile = (await readLocalProfile()) ?? EMPTY_LOCAL_PROFILE;
  await writeLocalProfile(profile);
  return userId;
}

/** The last day shown is kept outside the database, so it needs clearing too. */
function forgetLastDay() {
  try {
    localStorage.removeItem(LAST_DAY_KEY);
  } catch {
    // Storage blocked, so there is nothing kept there either.
  }
}

export async function clearLocalSession(): Promise<void> {
  const userId = readLocalUserId();
  clearCookie(LOCAL_SESSION_COOKIE);
  clearCookie(LOCAL_PROFILE_COOKIE);
  forgetLastDay();
  try {
    const db = getDb();
    if (userId) {
      await db.localProfiles.delete(userId);
    }
    await Promise.all([
      db.activeWorkout.clear(),
      db.outbox.clear(),
      db.foodLogs.clear(),
      db.bodyMeasurements.clear(),
      db.dailySteps.clear(),
      db.localFoods.clear(),
      db.localExercises.clear(),
      db.localRoutines.clear(),
      db.localWorkouts.clear(),
      db.localWorkoutSets.clear(),
      db.localRecipeIngredients.clear(),
      db.localPortions.clear(),
      db.syncMeta.clear(),
    ]);
  } catch {
    // Offline or private mode — cookies are already cleared.
  }
}
