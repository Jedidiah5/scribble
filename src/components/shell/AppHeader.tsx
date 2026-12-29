"use client";

import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";

import { Wordmark } from "@/components/brand/BrandMark";

const titles: Record<string, string> = {
  "/today": "Today",
  "/food": "Food",
  "/train": "Train",
  "/me": "Me",
};

function subscribeScroll(onChange: () => void) {
  window.addEventListener("scroll", onChange, { passive: true });
  return () => window.removeEventListener("scroll", onChange);
}

/** Large titles live in the page. Once one scrolls away, it docks up here. */
export function AppHeader() {
  const pathname = usePathname();
  const docked = useSyncExternalStore(
    subscribeScroll,
    () => window.scrollY > 44,
    () => false,
  );
  const section = Object.entries(titles).find(
    ([href]) => pathname === href || pathname.startsWith(`${href}/`),
  )?.[1];

  return (
    <header
      className="app-header sticky top-0 z-30"
      data-docked={docked || undefined}
    >
      <div className="relative mx-auto flex h-13 w-full max-w-lg items-center px-5">
        <Wordmark />
        {section ? (
          <p
            aria-hidden="true"
            className="app-header-title absolute inset-x-0 text-center text-[17px] font-semibold tracking-tight"
          >
            {section}
          </p>
        ) : null}
      </div>
    </header>
  );
}
