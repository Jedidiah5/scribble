"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

const tabs = [
  { href: "/today", label: "Today", icon: TodayIcon },
  { href: "/food", label: "Food", icon: FoodIcon },
  { href: "/train", label: "Train", icon: TrainIcon },
  { href: "/me", label: "Me", icon: MeIcon },
] as const;

export function BottomNav() {
  const pathname = usePathname();
  const router = useRouter();

  return (
    <nav
      aria-label="Main"
      className="glass-bar fixed inset-x-0 bottom-0 z-40"
    >
      <ul className="mx-auto flex max-w-lg items-stretch">
        {tabs.map((tab) => {
          const active =
            pathname === tab.href || pathname.startsWith(`${tab.href}/`);
          const Icon = tab.icon;

          return (
            <li key={tab.href} className="flex-1">
              <Link
                href={tab.href}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 px-2 py-2 ${
                  active ? "text-ink" : "text-muted"
                }`}
                aria-current={active ? "page" : undefined}
                onClick={(event) => {
                  if (
                    active ||
                    event.metaKey ||
                    event.ctrlKey ||
                    event.shiftKey ||
                    event.altKey
                  ) {
                    return;
                  }
                  const reduced = window.matchMedia(
                    "(prefers-reduced-motion: reduce)",
                  ).matches;
                  const doc = document as Document & {
                    startViewTransition?: (cb: () => void) => void;
                  };
                  if (!reduced && typeof doc.startViewTransition === "function") {
                    event.preventDefault();
                    doc.startViewTransition(() => {
                      router.push(tab.href);
                    });
                  }
                }}
              >
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-full ${
                    active ? "bg-fill" : ""
                  }`}
                >
                  <Icon active={active} />
                </span>
                <span
                  className={`font-sans text-[11px] tracking-tight ${
                    active ? "font-semibold" : "font-medium"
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

function TodayIcon({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? 2.2 : 1.7}
    >
      <rect x="4" y="5" width="16" height="15" rx="1.5" />
      <path d="M8 3.5v3M16 3.5v3M4 10h16" />
    </svg>
  );
}

function FoodIcon({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? 2.2 : 1.7}
    >
      <path d="M5 11c0 5 3 8 7 8s7-3 7-8" />
      <path d="M4 11h16" />
      <path d="M12 4v4" />
    </svg>
  );
}

function TrainIcon({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? 2.2 : 1.7}
    >
      <path d="M4 9v6M7 7v10M17 7v10M20 9v6M7 12h10" />
    </svg>
  );
}

function MeIcon({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? 2.2 : 1.7}
    >
      <circle cx="12" cy="8" r="3.2" />
      <path d="M5.5 19c1.2-3.2 3.4-4.8 6.5-4.8S17.3 15.8 18.5 19" />
    </svg>
  );
}
