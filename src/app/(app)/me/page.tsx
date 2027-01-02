import { Suspense } from "react";
import { redirect } from "next/navigation";

import { MeRows } from "@/components/me/MeRows";
import { PageSkeleton } from "@/components/ui/PageSkeleton";
import { PageTitle } from "@/components/ui/PageTitle";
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

      <MeRows
        mode={user.mode}
        admin={Boolean(profile?.is_admin)}
        profile={{
          displayName: profile?.display_name?.trim() || "",
          goal: profile?.goal ?? null,
          useFor: profile?.use_for ?? "both",
          units: profile?.units ?? "metric",
          kcalTarget: profile?.kcal_target != null ? Number(profile.kcal_target) : null,
          proteinG: profile?.protein_g != null ? Number(profile.protein_g) : null,
          carbsG: profile?.carbs_g != null ? Number(profile.carbs_g) : null,
          fatG: profile?.fat_g != null ? Number(profile.fat_g) : null,
          sex: profile?.sex ?? null,
          birthDate: profile?.birth_date ?? null,
          heightCm,
          weightKg,
          activityLevel: profile?.activity_level ?? null,
          paceKgWeek: profile?.pace_kg_week ?? null,
          targetMode: profile?.target_mode ?? "fixed",
        }}
      />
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
