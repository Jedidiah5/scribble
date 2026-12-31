"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { PaperDialog } from "@/components/ui/PaperDialog";
import { isLocalModeActive } from "@/lib/auth/local-session-client";
import {
  noteInstallClosed,
  noteInstalled,
  onShowInstallSteps,
  readInstallHistory,
  useInstallPlace,
} from "@/lib/pwa/install-client";
import { installSteps, shouldAskToInstall, type StepIcon } from "@/lib/pwa/install-guide";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

/** Long enough to see the app first. */
const ASK_AFTER_MS = 2500;

/** Shows people using the website how to put Scribble on their Home Screen. */
export function InstallPrompt() {
  const place = useInstallPlace();
  const onToday = usePathname() === "/today";
  const [open, setOpen] = useState(false);
  /** Android can do it in one tap, when the browser offers. */
  const [oneTap, setOneTap] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const onOffer = (event: Event) => {
      event.preventDefault();
      setOneTap(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      noteInstalled();
      setOpen(false);
    };
    window.addEventListener("beforeinstallprompt", onOffer);
    window.addEventListener("appinstalled", onInstalled);
    const stop = onShowInstallSteps(() => setOpen(true));
    return () => {
      window.removeEventListener("beforeinstallprompt", onOffer);
      window.removeEventListener("appinstalled", onInstalled);
      stop();
    };
  }, []);

  // Only on Today, so it never lands on top of someone logging food.
  useEffect(() => {
    if (!place || !onToday || !shouldAskToInstall(readInstallHistory(), Date.now())) return;
    const timer = window.setTimeout(() => setOpen(true), ASK_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [place, onToday]);

  if (!place) return null;

  const close = () => {
    setOpen(false);
    noteInstallClosed();
  };

  const install = async () => {
    if (!oneTap) return;
    await oneTap.prompt();
    const { outcome } = await oneTap.userChoice;
    // The browser lets each offer be used once.
    setOneTap(null);
    setOpen(false);
    if (outcome === "accepted") noteInstalled();
    else noteInstallClosed();
  };

  return (
    <PaperDialog
      centered
      open={open}
      title={place === "in-app" ? "Open Scribble in your browser" : "Add Scribble to your Home Screen"}
      cancelLabel={oneTap ? "Not now" : "Got it"}
      confirmLabel="Install"
      onConfirm={oneTap ? () => void install() : undefined}
      onCancel={close}
    >
      <p>
        {place === "in-app"
          ? "Then you can add it to your Home Screen and open it like an app."
          : "It opens full screen like an app, so you never have to look for the link."}
      </p>
      {oneTap ? null : (
        <ol className="mt-4 flex flex-col gap-2">
          {installSteps(place).map((step, i) => (
            <li key={step.text} className="surface-inset flex min-h-13 items-center gap-3 rounded-2xl px-3 py-2">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-ink text-sm font-bold tabular-nums text-card">
                {i + 1}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-semibold text-ink">{step.text}</span>
                {step.hint ? <span className="block text-[13px] leading-snug">{step.hint}</span> : null}
              </span>
              <Icon name={step.icon} />
            </li>
          ))}
        </ol>
      )}
      {place.startsWith("ios") ? (
        <p className="mt-3 text-[13px]">
          {isLocalModeActive()
            ? "You are using Scribble without an account, so food you logged here may not show up there."
            : "You may need to sign in once more the first time you open it."}
        </p>
      ) : null}
    </PaperDialog>
  );
}

const DRAWN: Record<StepIcon, React.ReactNode> = {
  more: (
    <g fill="currentColor" stroke="none">
      <circle cx="5" cy="12" r="1.9" />
      <circle cx="12" cy="12" r="1.9" />
      <circle cx="19" cy="12" r="1.9" />
    </g>
  ),
  dots: (
    <g fill="currentColor" stroke="none">
      <circle cx="12" cy="5" r="1.9" />
      <circle cx="12" cy="12" r="1.9" />
      <circle cx="12" cy="19" r="1.9" />
    </g>
  ),
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  share: <path d="M12 15V3.5M8 7l4-4 4 4M7.5 10.5h-2v10h13v-10h-2" />,
  add: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="4" />
      <path d="M12 8.5v7M8.5 12h7" />
    </>
  ),
  done: <path d="m5 12.5 4.5 4.5L19 7" />,
  browser: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" />
    </>
  ),
};

function Icon({ name }: { name: StepIcon }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      aria-hidden="true"
      className="shrink-0 text-ink"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {DRAWN[name]}
    </svg>
  );
}
