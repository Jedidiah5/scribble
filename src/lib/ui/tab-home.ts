"use client";

import { useEffect, useRef } from "react";

const EVENT = "scribble:tab-home";

/** Tapping the tab you are already on goes back to its first screen. */
export function announceTabHome(href: string) {
  window.scrollTo({ top: 0 });
  window.dispatchEvent(new CustomEvent(EVENT, { detail: href }));
}

export function useTabHome(href: string, goHome: () => void) {
  const latest = useRef(goHome);
  useEffect(() => {
    latest.current = goHome;
  }, [goHome]);
  useEffect(() => {
    const onHome = (event: Event) => {
      if ((event as CustomEvent<string>).detail === href) latest.current();
    };
    window.addEventListener(EVENT, onHome);
    return () => window.removeEventListener(EVENT, onHome);
  }, [href]);
}
