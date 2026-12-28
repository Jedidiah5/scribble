import { Suspense } from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";

import { Wordmark } from "@/components/brand/BrandMark";
import { OnboardingWizard } from "@/components/onboarding/OnboardingWizard";
import { SculpturalHero } from "@/components/three/SculpturalHero";
import { getServerAppUser, getServerProfile } from "@/lib/auth/app-user-server";

/** Onboarding reads the session — request-time only. */
export const instant = false;

async function OnboardingGate() {
  await io();

  const user = await getServerAppUser();

  if (!user) {
    redirect("/login?next=/onboarding");
  }

  const profile = await getServerProfile(user);

  if (profile?.kcal_target != null) {
    redirect("/today");
  }

  return (
    <main className="scribble-enter flex min-h-full flex-1 flex-col">
      <div className="flex justify-center px-4 pt-4">
        <Wordmark />
      </div>
      <SculpturalHero className="px-4" />
      <OnboardingWizard />
    </main>
  );
}

export default function OnboardingPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-full flex-1 items-center justify-center p-4 font-sans text-sm text-muted">
          Loading…
        </main>
      }
    >
      <OnboardingGate />
    </Suspense>
  );
}
