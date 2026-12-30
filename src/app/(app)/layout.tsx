import { Suspense } from "react";
import { redirect } from "next/navigation";

import { AppShell } from "@/components/shell/AppShell";
import { PageSkeleton } from "@/components/ui/PageSkeleton";
import { getServerAppUser, getServerProfile } from "@/lib/auth/app-user-server";
import { maybeSendWelcomeEmail } from "@/lib/email/welcome-server";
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

  await maybeSendWelcomeEmail(user);

  return <AppShell>{children}</AppShell>;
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
