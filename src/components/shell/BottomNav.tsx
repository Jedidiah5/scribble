"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const allTabs = [
  { href: "/today", label: "Today", key: "today" },
  { href: "/food", label: "Food", key: "food" },
  { href: "/train", label: "Train", key: "gym" },
  { href: "/me", label: "Me", key: "me" },
] as const;

function orderTabs(useFor: string | null | undefined) {
  if (useFor === "food") {
    return [allTabs[0], allTabs[1], allTabs[2], allTabs[3]];
  }
  if (useFor === "gym") {
    return [allTabs[0], allTabs[2], allTabs[1], allTabs[3]];
  }
  return [...allTabs];
}

export function BottomNav({ useFor }: { useFor?: string | null }) {
  const pathname = usePathname();
  const tabs = orderTabs(useFor);

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t-[1.5px] border-ink bg-card/95 backdrop-blur-sm"
    >
      <ul className="mx-auto flex max-w-lg items-stretch">
        {tabs.map((tab) => {
          const active =
            pathname === tab.href || pathname.startsWith(`${tab.href}/`);

          return (
            <li key={tab.href} className="flex-1">
              <Link
                href={tab.href}
                className={`flex min-h-11 flex-col items-center justify-center gap-0.5 px-2 py-2 text-xs font-semibold tracking-wide ${
                  active ? "text-tomato" : "text-muted"
                }`}
                aria-current={active ? "page" : undefined}
              >
                <span
                  className={`font-hand text-2xl leading-none ${
                    active ? "font-bold" : "font-medium"
                  }`}
                >
                  {tab.label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="h-[env(safe-area-inset-bottom)]" />
    </nav>
  );
}
