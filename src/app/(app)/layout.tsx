import { Suspense } from "react";
import { redirect } from "next/navigation";

import { AppShell } from "@/components/shell/AppShell";
import { isProfileOnboarded } from "@/lib/onboarding/profile-complete";
import { createClient } from "@/lib/supabase/server";

/** Auth + profile gate — allowed to block; no useful static shell. */
export const instant = false;

async function AuthedAppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("kcal_target, use_for, display_name")
    .eq("id", user.id)
    .maybeSingle();

  if (!isProfileOnboarded(profile)) {
    redirect("/onboarding");
  }

  return (
    <AppShell useFor={profile?.use_for ?? "both"}>{children}</AppShell>
  );
}

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-full flex-1 items-center justify-center p-4 font-sans text-sm text-muted">
          Loading…
        </div>
      }
    >
      <AuthedAppLayout>{children}</AuthedAppLayout>
    </Suspense>
  );
}
