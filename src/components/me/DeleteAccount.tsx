"use client";

import { useState } from "react";

import { PaperDialog } from "@/components/ui/PaperDialog";
import { clearLocalSession } from "@/lib/auth/local-session-client";
import { tryCreateClient } from "@/lib/supabase/client";

const WORD = "delete";
const FAILED = "Your account could not be deleted. Check your connection and try again.";

export function DeleteAccount() {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const close = () => {
    if (pending) return;
    setOpen(false);
    setTyped("");
    setError(null);
  };

  const remove = async () => {
    if (typed.trim().toLowerCase() !== WORD) {
      setError(`Type ${WORD} to confirm.`);
      return;
    }
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/account/delete", { method: "POST" });
      if (!res.ok) {
        const json = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(json?.error ?? FAILED);
      }
    } catch (err) {
      setError(err instanceof TypeError ? FAILED : (err as Error).message);
      setPending(false);
      return;
    }
    await tryCreateClient()?.auth.signOut({ scope: "local" }).catch(() => null);
    await clearLocalSession();
    window.location.replace("/login");
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-13 items-center text-left text-[17px] font-medium text-tomato"
      >
        Delete my account
      </button>
      <PaperDialog
        open={open}
        centered
        tone="danger"
        title="Delete your account?"
        confirmLabel="Delete for good"
        cancelLabel="Keep it"
        pending={pending}
        onConfirm={() => void remove()}
        onCancel={close}
      >
        <p>
          This removes your profile, food diary, workouts, weight, steps and your own foods. It
          can’t be undone.
        </p>
        <label className="mt-4 block" htmlFor="delete-word">
          <span className="text-sm font-semibold text-ink">Type {WORD} to confirm</span>
          <input
            id="delete-word"
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            autoComplete="off"
            autoCapitalize="none"
            className="field mt-1 min-h-12 w-full rounded-2xl px-4 text-ink"
          />
        </label>
        {error ? (
          <p role="alert" className="mt-2 text-sm text-tomato">
            {error}
          </p>
        ) : null}
      </PaperDialog>
    </>
  );
}
