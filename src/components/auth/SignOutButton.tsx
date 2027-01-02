"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { signOutHere } from "@/lib/auth/sign-out";

export function SignOutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function onClick() {
    setPending(true);
    await signOutHere();
    router.replace("/login");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={() => void onClick()}
      disabled={pending}
      className="inline-flex min-h-13 items-center text-left text-[17px] font-medium text-tomato disabled:opacity-60"
    >
      {pending ? "Signing out…" : "Sign out"}
    </button>
  );
}
