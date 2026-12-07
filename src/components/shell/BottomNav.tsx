"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  { href: "/today", label: "Today" },
  { href: "/food", label: "Food" },
  { href: "/train", label: "Train" },
  { href: "/me", label: "Me" },
] as const;

export function BottomNav() {
  const pathname = usePathname();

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
