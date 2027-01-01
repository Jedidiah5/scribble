"use client";

import { useSyncExternalStore } from "react";

import type { PlanAnswers, Swaps } from "./plan";

/** The plan they are following. The workouts themselves are saved as routines. */
export type SavedPlan = {
  answers: PlanAnswers;
  swaps: Swaps;
  /** Which routine is on which day, 0 is Monday. */
  week: { day: number; routineId: string }[];
  cardioDay: number | null;
  /** Routines from earlier plans that have history, so they are kept but not listed. */
  retired: string[];
};

const PLAN_KEY = "scribble-plan:";
const SKIP_KEY = "scribble-plan-skip";
const CHANGED = "scribble:plan";

const read = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage blocked: the routines are still saved, only the days are lost.
  }
  window.dispatchEvent(new Event(CHANGED));
}

function watch(onChange: () => void) {
  window.addEventListener(CHANGED, onChange);
  return () => window.removeEventListener(CHANGED, onChange);
}

let parsed: { raw: string | null; plan: SavedPlan | null } = { raw: null, plan: null };

export function readPlan(userId: string): SavedPlan | null {
  const raw = read(PLAN_KEY + userId);
  if (raw !== parsed.raw) {
    try {
      parsed = { raw, plan: raw ? (JSON.parse(raw) as SavedPlan) : null };
    } catch {
      parsed = { raw, plan: null };
    }
  }
  return parsed.plan;
}

export const storePlan = (userId: string, plan: SavedPlan) =>
  write(PLAN_KEY + userId, JSON.stringify(plan));

export const usePlan = (userId: string): SavedPlan | null =>
  useSyncExternalStore(watch, () => readPlan(userId), () => null);

/** "I know what I'm doing." He stops offering, but can still be asked. */
export const skipPlans = () => write(SKIP_KEY, "1");

export const usePlansSkipped = (): boolean =>
  useSyncExternalStore(watch, () => read(SKIP_KEY) === "1", () => false);
