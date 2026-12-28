"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { startLocalSession } from "@/lib/auth/local-session-client";

export function LocalModeButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onClick() {
    setPending(true);
    setError(null);
    try {
      await startLocalSession();
      router.replace("/onboarding");
      router.refresh();
    } catch {
      setError("Could not start on this device. Try again.");
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={() => void onClick()}
        disabled={pending}
        className="min-h-11 rounded-full border border-black/[0.08] bg-fill px-4 py-2 font-sans text-sm font-semibold text-ink disabled:opacity-60"
      >
        {pending ? "Starting…" : "Continue on this device (no account needed yet)"}
      </button>
      {error ? (
        <p className="font-sans text-sm text-tomato" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
