"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const DISMISS_KEY = "scribble-install-dismissed";

function isIosSafari(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  const iOS =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const webkit = /WebKit/.test(ua);
  const notOther = !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
  return iOS && webkit && notOther;
}

function isStandalone(): boolean {
  if (typeof window === "undefined") return true;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    nav.standalone === true
  );
}

function readDismissed(): boolean {
  try {
    return localStorage.getItem(DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}

function subscribeDismissed(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  return () => window.removeEventListener("storage", onStoreChange);
}

export function InstallPrompt() {
  const standalone = useSyncExternalStore(
    () => () => {},
    () => isStandalone(),
    () => true,
  );
  const ios = useSyncExternalStore(
    () => () => {},
    () => isIosSafari(),
    () => false,
  );
  const storageDismissed = useSyncExternalStore(
    subscribeDismissed,
    readDismissed,
    () => true,
  );

  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(
    null,
  );
  const [localDismissed, setLocalDismissed] = useState(false);
  const dismissed = storageDismissed || localDismissed;

  useEffect(() => {
    if (standalone) return;

    const onBip = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onBip);
    return () => window.removeEventListener("beforeinstallprompt", onBip);
  }, [standalone]);

  function dismiss() {
    try {
      localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // ignore
    }
    setLocalDismissed(true);
    setDeferred(null);
  }

  async function install() {
    if (!deferred) return;
    await deferred.prompt();
    await deferred.userChoice;
    setDeferred(null);
    dismiss();
  }

  if (standalone || dismissed) return null;

  if (deferred) {
    return (
      <div className="fixed inset-x-0 bottom-20 z-40 mx-auto w-full max-w-lg px-4">
        <div className="flex items-center gap-3 rounded-2xl border border-black/[0.08] bg-card p-3 shadow-[0_8px_30px_rgba(0,0,0,0.06)]">
          <p className="flex-1 font-sans text-sm text-ink">
            Install Scribble on your home screen.
          </p>
          <button
            type="button"
            onClick={() => void install()}
            className="min-h-11 rounded-2xl border border-black/[0.08] bg-ink px-3 font-sans text-sm font-semibold text-card"
          >
            Install
          </button>
          <button
            type="button"
            onClick={dismiss}
            className="min-h-11 min-w-11 rounded-2xl border border-black/[0.08] px-2 font-sans text-xs font-semibold"
            aria-label="Dismiss install prompt"
          >
            ×
          </button>
        </div>
      </div>
    );
  }

  if (ios) {
    return (
      <div className="fixed inset-x-0 bottom-20 z-40 mx-auto w-full max-w-lg px-4">
        <div className="rounded-2xl border border-black/[0.08] bg-fill p-3 shadow-[0_8px_30px_rgba(0,0,0,0.06)]">
          <div className="flex items-start gap-2">
            <p className="flex-1 font-sans text-base text-ink">
              On iPhone: tap Share, then{" "}
              <span className="font-bold">Add to Home Screen</span>.
            </p>
            <button
              type="button"
              onClick={dismiss}
              className="min-h-11 min-w-11 rounded-2xl border border-black/[0.08] bg-card px-2 font-sans text-xs font-semibold"
              aria-label="Dismiss install hint"
            >
              ×
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
