"use client";

import { usePathname } from "next/navigation";

import { Wordmark } from "@/components/brand/BrandMark";

const titles: Record<string, string> = {
  "/today": "Today",
  "/food": "Food",
  "/train": "Train",
  "/me": "Me",
};

export function AppHeader() {
  const pathname = usePathname();
  const section =
    Object.entries(titles).find(
      ([href]) => pathname === href || pathname.startsWith(`${href}/`),
    )?.[1] ?? "Scribble";

  return (
    <header className="glass-bar sticky top-0 z-30">
      <div className="mx-auto flex min-h-14 w-full max-w-lg items-center justify-between gap-3 px-4">
        <Wordmark />
        <p className="font-sans text-sm font-semibold tracking-tight text-ink">
          {section}
        </p>
      </div>
    </header>
  );
}
