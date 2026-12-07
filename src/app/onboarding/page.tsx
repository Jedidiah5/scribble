import { redirect } from "next/navigation";

import { OnboardingWizard } from "@/components/onboarding/OnboardingWizard";
import { createClient } from "@/lib/supabase/server";

export default async function OnboardingPage() {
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
