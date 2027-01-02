"use client";

import { showInstallSteps, useInstallPlace } from "@/lib/pwa/install-client";

/** Opens the steps again from Me. Gone once Scribble is installed. */
export function InstallRow() {
  const place = useInstallPlace();
  if (!place) return null;
  return (
    <button
      type="button"
      onClick={showInstallSteps}
      className="inline-flex min-h-14 items-center text-left text-[17px] font-semibold tracking-[-0.015em]"
    >
      Add to Home Screen
    </button>
  );
}
