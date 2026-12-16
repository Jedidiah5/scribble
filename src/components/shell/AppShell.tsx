import { InstallPrompt } from "@/components/pwa/InstallPrompt";
import { SyncBootstrap } from "@/components/pwa/SyncBootstrap";
import { BottomNav } from "./BottomNav";

export function AppShell({
  children,
  useFor = "both",
}: {
  children: React.ReactNode;
  useFor?: string | null;
}) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <SyncBootstrap />
      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col px-4 pb-24 pt-6">
        {children}
      </div>
      <InstallPrompt />
      <BottomNav useFor={useFor} />
    </div>
  );
}
