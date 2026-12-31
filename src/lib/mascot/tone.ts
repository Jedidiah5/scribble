"use client";

import { useSyncExternalStore } from "react";

import type { Tone, Topic } from "./remarks";

const TONE_KEY = "scribble-scribby-tone";
const SAID_KEY = "scribble-scribby-said";
const CHANGED = "scribble:tone";
const TONES: readonly string[] = ["sweet", "cheeky", "savage", "quiet"] satisfies Tone[];
const DEFAULT_TONE: Tone = "cheeky";
/** He does not start talking again straight after the last time. */
const BREAK_MS = 10 * 60_000;

function readTone(): Tone {
  try {
    const saved = localStorage.getItem(TONE_KEY);
    return saved && TONES.includes(saved) ? (saved as Tone) : DEFAULT_TONE;
  } catch {
    return DEFAULT_TONE;
  }
}

function watch(onChange: () => void) {
  window.addEventListener(CHANGED, onChange);
  return () => window.removeEventListener(CHANGED, onChange);
}

/** Kept on this phone. */
export function useTone(): Tone {
  return useSyncExternalStore(watch, readTone, () => DEFAULT_TONE);
}

export function saveTone(tone: Tone) {
  try {
    localStorage.setItem(TONE_KEY, tone);
  } catch {
    // Storage blocked: he stays cheeky.
  }
  window.dispatchEvent(new Event(CHANGED));
}

type Said = { date: string; topics: Topic[]; at: number };

function readSaid(date: string): Said {
  try {
    const said = JSON.parse(localStorage.getItem(SAID_KEY) ?? "null") as Said | null;
    if (said?.date === date) return said;
  } catch {
    // Treat it as a new day.
  }
  return { date, topics: [], at: 0 };
}

/** The first thing he has not brought up today. Null when he should keep quiet. */
export function nextUnsaid<T extends { topic: Topic }>(
  things: T[],
  date: string,
  now: number,
): T | null {
  const said = readSaid(date);
  if (now - said.at < BREAK_MS) return null;
  return things.find((thing) => !said.topics.includes(thing.topic)) ?? null;
}

export function noteSaid(topic: Topic, date: string, now: number) {
  const said = readSaid(date);
  try {
    localStorage.setItem(
      SAID_KEY,
      JSON.stringify({ date, topics: [...said.topics, topic], at: now }),
    );
  } catch {
    // He may repeat himself, nothing worse.
  }
}
