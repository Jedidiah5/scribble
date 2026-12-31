import { Suspense } from "react";
import { redirect } from "next/navigation";
import { after } from "next/server";

import { AppShell } from "@/components/shell/AppShell";
import { PageSkeleton } from "@/components/ui/PageSkeleton";
import { loadPageUser } from "@/lib/auth/app-user-server";
import { maybeSendWelcomeEmail } from "@/lib/email/welcome-server";
import { isProfileOnboarded } from "@/lib/onboarding/profile-complete";
import { showsTraining } from "@/lib/profile/use-for";

/** Auth + profile gate — allowed to block; no useful static shell. */
export const instant = false;

async function AuthedAppLayout({ children }: { children: React.ReactNode }) {
  const { user, loaded, profile } = await loadPageUser();

  if (!user) {
    redirect("/login");
  }

  // Only a real "no targets yet" goes to onboarding, never a slow answer.
  if (loaded && !isProfileOnboarded(profile)) {
    redirect("/onboarding");
  }

  after(() => maybeSendWelcomeEmail(user));

  return <AppShell training={showsTraining(profile?.use_for)}>{children}</AppShell>;
}

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex w-full max-w-lg flex-1 flex-col px-4 pt-16">
          <PageSkeleton label="Loading Scribble" />
        </div>
      }
    >
      <AuthedAppLayout>{children}</AuthedAppLayout>
    </Suspense>
  );
}
