import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";

import { SignOutButton } from "@/components/auth/SignOutButton";
import { BodyMeasurements } from "@/components/body/BodyMeasurements";
import { AppleHealthSteps } from "@/components/body/AppleHealthSteps";
import { StepsLog } from "@/components/body/StepsLog";
import { ProfileEditor } from "@/components/me/ProfileEditor";
import { SyncStatus } from "@/components/me/SyncStatus";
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
        <h1 className="mt-1 font-sans text-4xl font-semibold tracking-tight text-ink">
          {profile?.display_name?.trim() || "Profile"}
        </h1>
      </header>

      <SyncStatus mode={user.mode} />

      <ProfileEditor
        displayName={profile?.display_name?.trim() || ""}
        goal={profile?.goal ?? null}
        units={profile?.units ?? "metric"}
        kcalTarget={profile?.kcal_target != null ? Number(profile.kcal_target) : null}
        proteinG={profile?.protein_g != null ? Number(profile.protein_g) : null}
        carbsG={profile?.carbs_g != null ? Number(profile.carbs_g) : null}
        fatG={profile?.fat_g != null ? Number(profile.fat_g) : null}
        sex={profile?.sex ?? null}
        birthDate={profile?.birth_date ?? null}
        heightCm={heightCm}
        weightKg={weightKg}
        activityLevel={profile?.activity_level ?? null}
        paceKgWeek={profile?.pace_kg_week ?? null}
        targetMode={profile?.target_mode ?? "fixed"}
      />

      <BodyMeasurements units={profile?.units ?? "metric"} />
      <StepsLog weightKg={weightKg} heightCm={heightCm} />
      <AppleHealthSteps />

      <div className="flex flex-col gap-2">
        <Link
          href="/about"
          className="inline-flex min-h-11 items-center justify-center rounded-2xl border border-black/[0.08] bg-card px-3 font-sans text-sm font-semibold shadow-[0_4px_16px_rgba(0,0,0,0.04)]"
        >
          About &amp; data credits
        </Link>
        {profile?.is_admin ? (
          <Link
            href="/admin"
            className="inline-flex min-h-11 items-center justify-center rounded-2xl border border-black/[0.08] bg-card px-3 font-sans text-sm font-semibold shadow-[0_4px_16px_rgba(0,0,0,0.04)]"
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
