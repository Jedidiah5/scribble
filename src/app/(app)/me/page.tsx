import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";

import { SignOutButton } from "@/components/auth/SignOutButton";
import { BodyMeasurements } from "@/components/body/BodyMeasurements";
import { StepsLog } from "@/components/body/StepsLog";
import {
  getServerAppUser,
  getServerLatestWeight,
  getServerProfile,
} from "@/lib/auth/app-user-server";

export const instant = false;

async function MeContent() {
  const user = await getServerAppUser();

  if (!user) {
    redirect("/login?next=/me");
  }

  const profile = await getServerProfile(user);
  const weightKg = await getServerLatestWeight(user);
  const heightCm =
    profile?.height_cm != null ? Number(profile.height_cm) : null;

  return (
    <section className="flex flex-1 flex-col gap-6">
      <header>
        <p className="font-sans text-sm font-semibold uppercase tracking-widest text-muted">
          Me
        </p>
        <h1 className="mt-1 font-display text-4xl text-ink">
          {profile?.display_name?.trim() || "Profile"}
        </h1>
        {user.mode === "local" ? (
          <p className="mt-1 font-sans text-sm text-muted">
            Using Scribble on this device. Sign in later to sync.
          </p>
        ) : null}
        {profile?.kcal_target != null ? (
          <p className="mt-1 font-sans text-sm text-muted">
            Targets · {Number(profile.kcal_target)} kcal · P{" "}
            {profile.protein_g ?? "—"} · C {profile.carbs_g ?? "—"} · F{" "}
            {profile.fat_g ?? "—"}
          </p>
        ) : null}
      </header>

      <BodyMeasurements units={profile?.units ?? "metric"} />
      <StepsLog weightKg={weightKg} heightCm={heightCm} />

      <div className="flex flex-col gap-2">
        <Link
          href="/about"
          className="inline-flex min-h-11 items-center justify-center rounded-sm border-[1.5px] border-ink bg-card px-3 font-sans text-sm font-semibold shadow-[2px_2px_0_0_var(--ink)]"
        >
          About &amp; data credits
        </Link>
        {profile?.is_admin ? (
          <Link
            href="/admin"
            className="inline-flex min-h-11 items-center justify-center rounded-sm border-[1.5px] border-ink bg-card px-3 font-sans text-sm font-semibold shadow-[2px_2px_0_0_var(--ink)]"
          >
            Admin metrics
          </Link>
        ) : null}
        <SignOutButton />
      </div>
    </section>
  );
}

export default function MePage() {
  return (
    <Suspense
      fallback={<p className="font-sans text-sm text-muted">Loading profile…</p>}
    >
      <MeContent />
    </Suspense>
  );
}
