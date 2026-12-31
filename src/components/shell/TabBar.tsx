"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useTransition } from "react";

import { Refraction } from "@/components/ui/Refraction";
import { createDroplet, DROPLET_BLEED, type Droplet } from "@/lib/ui/droplet";
import { tapHaptic } from "@/lib/ui/haptics";
import { announceTabHome } from "@/lib/ui/tab-home";

const ALL_TABS = [
  { href: "/today", label: "Today", Icon: TodayIcon },
  { href: "/food", label: "Food", Icon: FoodIcon },
  { href: "/train", label: "Train", Icon: TrainIcon },
  { href: "/me", label: "Me", Icon: MeIcon },
] as const;

const DRAG_START_PX = 6;
/** How long a tab may take to open before the page is loaded afresh. */
const STUCK_MS = 6000;

function tabIndex(tabs: readonly { href: string }[], pathname: string): number {
  const i = tabs.findIndex(
    (tab) => pathname === tab.href || pathname.startsWith(`${tab.href}/`),
  );
  return Math.max(i, 0);
}

export function TabBar({ training }: { training: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const tabs = useMemo(
    () => ALL_TABS.filter((tab) => training || tab.href !== "/train"),
    [training],
  );
  const active = tabIndex(tabs, pathname);

  const bar = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const lens = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const rim = useRef<HTMLDivElement>(null);
  const droplet = useRef<Droplet | null>(null);
  const press = useRef<{ x: number; dragging: boolean } | null>(null);
  const swallowClick = useRef(false);
  const [opening, startOpening] = useTransition();
  const trip = useRef<{ from: number; to: number } | null>(null);

  const open = useCallback(
    (next: number) => {
      droplet.current?.moveTo(next);
      if (next === active) {
        trip.current = null;
        announceTabHome(tabs[next].href);
        return;
      }
      tapHaptic();
      trip.current = { from: active, to: next };
      startOpening(() => router.push(tabs[next].href));
    },
    [active, router, tabs],
  );

  // The router can remember a wrong answer for a tab, or wait on a request that
  // never comes back. Either way the tap would do nothing, so load the page.
  useEffect(() => {
    const finish = () => {
      const { from, to } = trip.current ?? {};
      trip.current = null;
      if (to == null || active !== from) return;
      if (navigator.onLine) window.location.assign(tabs[to].href);
      else droplet.current?.moveTo(active);
    };
    if (!opening) {
      finish();
      return;
    }
    const timer = window.setTimeout(finish, STUCK_MS);
    return () => window.clearTimeout(timer);
  }, [active, opening, tabs]);

  useEffect(() => {
    const el = bar.current;
    if (!el || !body.current || !lens.current || !row.current || !rim.current) {
      return;
    }
    const next = createDroplet(
      {
        body: body.current,
        lens: lens.current,
        row: row.current,
        rim: rim.current,
      },
      tabs.length,
    );
    droplet.current = next;
    const observer = new ResizeObserver(() =>
      next.resize(el.offsetWidth, el.offsetHeight),
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      next.destroy();
      droplet.current = null;
    };
  }, [tabs.length]);

  useEffect(() => {
    droplet.current?.moveTo(active);
  }, [active, tabs.length]);

  const localX = (clientX: number) =>
    clientX - (bar.current?.getBoundingClientRect().left ?? 0);

  const endDrag = (clientX: number | null) => {
    const wasDragging = press.current?.dragging ?? false;
    press.current = null;
    if (!wasDragging || !droplet.current) return;
    const next =
      clientX == null ? active : droplet.current.nearest(localX(clientX));
    if (next === active) droplet.current.moveTo(active);
    else open(next);
  };

  return (
    <nav
      aria-label="Main"
      className="pointer-events-none fixed inset-x-0 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 px-5"
    >
      <div
        className="pointer-events-auto relative mx-auto h-16 max-w-[23rem] touch-none select-none"
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          swallowClick.current = false;
          press.current = { x: event.clientX, dragging: false };
        }}
        onPointerMove={(event) => {
          const p = press.current;
          if (!p) return;
          if (!p.dragging) {
            if (Math.abs(event.clientX - p.x) < DRAG_START_PX) return;
            p.dragging = true;
            swallowClick.current = true;
            event.currentTarget.setPointerCapture(event.pointerId);
          }
          droplet.current?.dragTo(localX(event.clientX));
        }}
        onPointerUp={(event) => endDrag(event.clientX)}
        onPointerCancel={() => endDrag(null)}
        onClickCapture={(event) => {
          if (!swallowClick.current) return;
          swallowClick.current = false;
          event.preventDefault();
          event.stopPropagation();
        }}
      >
        <div ref={bar} className="liquid h-full rounded-full" />
        <Refraction target={bar} radius={32} />

        <ul className="absolute inset-0 flex px-[5px]">
          {tabs.map(({ href, label, Icon }, i) => (
            <li key={href} className="flex-1">
              <Link
                href={href}
                prefetch
                draggable={false}
                aria-current={i === active ? "page" : undefined}
                className="flex h-full flex-col items-center justify-center gap-0.5 rounded-full text-[#48484d] active:!scale-100"
                onClick={(event) => {
                  if (
                    event.metaKey ||
                    event.ctrlKey ||
                    event.shiftKey ||
                    event.altKey
                  ) {
                    return;
                  }
                  event.preventDefault();
                  open(i);
                }}
              >
                <Icon />
                <span className="text-[10.5px] font-medium leading-none tracking-[-0.005em]">
                  {label}
                </span>
              </Link>
            </li>
          ))}
        </ul>

        <div aria-hidden="true" className="pointer-events-none">
          <div ref={body} className="droplet-body" />
          <div
            ref={lens}
            className="absolute"
            style={{ inset: -DROPLET_BLEED, clipPath: "inset(50%)" }}
          >
            <div
              ref={row}
              className="absolute flex px-[5px] text-ink"
              style={{ inset: DROPLET_BLEED }}
            >
              {tabs.map(({ href, label, Icon }) => (
                <div
                  key={href}
                  className="flex flex-1 flex-col items-center justify-center gap-0.5"
                >
                  <Icon active />
                  <span className="text-[10.5px] font-semibold leading-none tracking-[-0.005em]">
                    {label}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div ref={rim} className="droplet-rim" />
        </div>
      </div>
    </nav>
  );
}

type IconProps = { active?: boolean };

function Svg({
  active,
  children,
}: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="25"
      height="25"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? 2.1 : 1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

function TodayIcon({ active }: IconProps) {
  return (
    <Svg active={active}>
      <circle cx="12" cy="12" r="8" opacity={0.28} />
      <path d="M12 4a8 8 0 1 1-7.6 5.5" />
    </Svg>
  );
}

function FoodIcon({ active }: IconProps) {
  return (
    <Svg active={active}>
      <path d="M4 11.5h16a8 8 0 0 1-5 7.4V20H9v-1.1a8 8 0 0 1-5-7.4Z" />
      <path d="M9.5 8c-.9-1.3.9-2.2 0-3.5M14.5 8c-.9-1.3.9-2.2 0-3.5" />
    </Svg>
  );
}

function TrainIcon({ active }: IconProps) {
  return (
    <Svg active={active}>
      <path d="M7 6.5v11M17 6.5v11M3.8 9.5v5M20.2 9.5v5M7 12h10" />
    </Svg>
  );
}

function MeIcon({ active }: IconProps) {
  return (
    <Svg active={active}>
      <circle cx="12" cy="8.2" r="3.7" />
      <path d="M5 19.5c.9-3.4 3.5-5.1 7-5.1s6.1 1.7 7 5.1" />
    </Svg>
  );
}
