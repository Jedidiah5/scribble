"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { redeemInvite } from "@/lib/auth/actions";

export function InviteForm({ code }: { code: string }) {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    setError(null);

    startTransition(async () => {
      const result = await redeemInvite({ email, code });
      if (result.ok) {
        setMessage(result.message);
      } else {
        setError(result.message);
      }
    });
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <p className="font-sans text-sm text-muted">
        Invite code{" "}
        <span className="font-semibold text-ink">{code}</span>
      </p>

      <label className="flex flex-col gap-2 font-sans text-sm text-ink">
        Email
        <input
          type="email"
          name="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="min-h-11 rounded-sm border-[1.5px] border-ink bg-card px-3 py-2 text-base outline-none focus-visible:ring-2 focus-visible:ring-tomato"
        />
      </label>

      {error ? (
        <p className="font-sans text-sm text-tomato" role="alert">
          {error}
        </p>
      ) : null}
      {message ? (
        <p className="font-sans text-sm text-pen" role="status">
          {message}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="min-h-11 rounded-sm bg-ink px-4 py-2 font-sans text-sm font-semibold text-card disabled:opacity-60"
      >
        {pending ? "Sending…" : "Join Scribble"}
      </button>

      <p className="font-sans text-sm text-muted">
        Already joined?{" "}
        <Link href="/login" className="text-tomato underline underline-offset-2">
          Log in
        </Link>
        .
      </p>
    </form>
  );
}
