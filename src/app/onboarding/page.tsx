import { Suspense } from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";

import { Wordmark } from "@/components/brand/BrandMark";
import { OnboardingWizard } from "@/components/onboarding/OnboardingWizard";
import { BlobMascot } from "@/components/three/BlobMascot";
import { getServerAppUser, getServerProfile } from "@/lib/auth/app-user-server";
import { maybeSendWelcomeEmail } from "@/lib/email/welcome-server";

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

  await maybeSendWelcomeEmail(user);

  return (
    <main className="rise flex min-h-full flex-1 flex-col">
      <div className="flex justify-center px-4 pt-4">
        <Wordmark />
      </div>
      <div className="mx-auto w-full max-w-sm px-4">
        <BlobMascot
          mode="welcome"
          happiness={0.72}
          className="relative mx-auto h-20 w-full max-w-[10rem] sm:h-24"
        />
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
