import { Suspense } from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";

import { OnboardingWizard } from "@/components/onboarding/OnboardingWizard";
import { createClient } from "@/lib/supabase/server";

/** Onboarding reads the session — request-time only. */
export const instant = false;

async function OnboardingGate() {
  // Exclude this tree from the static prerender shell (auth + any Date reads).
  await io();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/onboarding");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("kcal_target")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.kcal_target != null) {
    redirect("/today");
  }

  return (
    <main className="flex min-h-full flex-1 flex-col">
      <p className="px-4 pt-4 text-center font-hand text-3xl font-bold text-tomato">
        scribble
      </p>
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
