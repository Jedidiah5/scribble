import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";

import { SignOutButton } from "@/components/auth/SignOutButton";
import { BodyMeasurements } from "@/components/body/BodyMeasurements";
import { AppleHealthSteps } from "@/components/body/AppleHealthSteps";
import { StepsLog } from "@/components/body/StepsLog";
import { InstallRow } from "@/components/pwa/InstallRow";
import { DeleteAccount } from "@/components/me/DeleteAccount";
import { CountryPicker } from "@/components/me/CountryPicker";
import { ScribbyTone } from "@/components/me/ScribbyTone";
import { ProfileEditor } from "@/components/me/ProfileEditor";
import { SyncStatus } from "@/components/me/SyncStatus";
import { PageTitle } from "@/components/ui/PageTitle";
import { PageSkeleton } from "@/components/ui/PageSkeleton";
import { loadPageUser, loadPageWeight } from "@/lib/auth/app-user-server";

export const instant = false;

async function MeContent() {
  const { user, profile } = await loadPageUser();

  if (!user) {
    redirect("/login?next=/me");
  }

  const weightKg = await loadPageWeight(user);
  const heightCm =
    profile?.height_cm != null ? Number(profile.height_cm) : null;

  return (
    <section className="stagger flex flex-1 flex-col gap-4">
      <PageTitle>{profile?.display_name?.trim() || "Profile"}</PageTitle>

      <ProfileEditor
        displayName={profile?.display_name?.trim() || ""}
        goal={profile?.goal ?? null}
        useFor={profile?.use_for ?? "both"}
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

      <CountryPicker />
      <ScribbyTone />

      <SyncStatus mode={user.mode} />

      <div className="surface flex flex-col divide-y divide-line px-5 py-1">
        <InstallRow />
        <Link
          href="/about"
          className="inline-flex min-h-13 items-center text-[17px] font-medium"
        >
          About &amp; data credits
        </Link>
        {profile?.is_admin ? (
          <Link
            href="/admin"
            className="inline-flex min-h-13 items-center text-[17px] font-medium"
          >
            Admin metrics
          </Link>
        ) : null}
        <SignOutButton />
        {user.mode === "remote" ? <DeleteAccount /> : null}
      </div>
    </section>
  );
}

export default function MePage() {
  return (
    <Suspense
      fallback={<PageSkeleton label="Loading profile" />}
    >
      <MeContent />
    </Suspense>
  );
}
