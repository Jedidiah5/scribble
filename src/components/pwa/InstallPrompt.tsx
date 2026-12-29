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
      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+4.75rem)] z-30 px-5">
        <div className="liquid rise pointer-events-auto mx-auto flex max-w-[23rem] items-center gap-3 rounded-[1.75rem] p-2 pl-5">
          <p className="flex-1 font-sans text-sm text-ink">
            Install Scribble on your home screen.
          </p>
          <button
            type="button"
            onClick={() => void install()}
            className="min-h-11 rounded-full bg-ink px-3 font-sans text-sm font-semibold text-card"
          >
            Install
          </button>
          <button
            type="button"
            onClick={dismiss}
            className="btn-quiet min-h-11 min-w-11 rounded-full px-2 font-sans text-xs font-semibold"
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
      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+4.75rem)] z-30 px-5">
        <div className="liquid rise pointer-events-auto mx-auto max-w-[23rem] rounded-[1.75rem] p-2 pl-5">
          <div className="flex items-center gap-2">
            <p className="flex-1 font-sans text-sm text-ink">
              On iPhone: tap Share, then{" "}
              <span className="font-bold">Add to Home Screen</span>.
            </p>
            <button
              type="button"
              onClick={dismiss}
              className="btn-quiet min-h-11 min-w-11 rounded-full px-2 font-sans text-xs font-semibold"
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
