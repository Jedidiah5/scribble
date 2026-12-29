import { Suspense } from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";

import { Wordmark } from "@/components/brand/BrandMark";
import { OnboardingWizard } from "@/components/onboarding/OnboardingWizard";
import { BlobMascot } from "@/components/three/BlobMascot";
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
      <div className="mx-auto w-full max-w-sm px-4">
        <BlobMascot mode="welcome" happiness={0.72} className="relative h-28 w-full" />
        <p className="text-center font-sans text-xs text-muted">
          Hi. Poke me if you like.
        </p>
      </div>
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
