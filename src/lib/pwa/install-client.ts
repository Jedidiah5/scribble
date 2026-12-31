"use client";

import { useSyncExternalStore } from "react";

import { installPlace, type InstallHistory, type InstallPlace } from "./install-guide";

const HISTORY_KEY = "scribble-install-asked";
const OPEN_EVENT = "scribble:show-install";
const NEVER_AGAIN = 99;

export function isInstalled(): boolean {
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return window.matchMedia("(display-mode: standalone)").matches || nav.standalone === true;
}

const nothingToWatch = () => () => {};

/** Where this phone would add Scribble from. Null when installed, or on a computer. */
export function useInstallPlace(): InstallPlace | null {
  return useSyncExternalStore(
    nothingToWatch,
    () => (isInstalled() ? null : installPlace(window.navigator)),
    () => null,
  );
}

export function readInstallHistory(): InstallHistory | null {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) ?? "null") as InstallHistory | null;
  } catch {
    return null;
  }
}

function write(history: InstallHistory) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  } catch {
    // Storage blocked: it asks again next visit.
  }
}

export function noteInstallClosed() {
  write({ closed: (readInstallHistory()?.closed ?? 0) + 1, lastClosed: Date.now() });
}

export function noteInstalled() {
  write({ closed: NEVER_AGAIN, lastClosed: Date.now() });
}

export function showInstallSteps() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

export function onShowInstallSteps(show: () => void) {
  window.addEventListener(OPEN_EVENT, show);
  return () => window.removeEventListener(OPEN_EVENT, show);
}
