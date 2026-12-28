import { Suspense } from "react";
import { redirect } from "next/navigation";

import { AppShell } from "@/components/shell/AppShell";
import { getServerAppUser, getServerProfile } from "@/lib/auth/app-user-server";
import { isProfileOnboarded } from "@/lib/onboarding/profile-complete";

/** Auth + profile gate — allowed to block; no useful static shell. */
export const instant = false;

async function AuthedAppLayout({ children }: { children: React.ReactNode }) {
  const user = await getServerAppUser();

  if (!user) {
    redirect("/login");
  }

  const profile = await getServerProfile(user);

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
