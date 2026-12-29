import { InstallPrompt } from "@/components/pwa/InstallPrompt";
import { SyncBootstrap } from "@/components/pwa/SyncBootstrap";
import { AppHeader } from "./AppHeader";
import { BottomNav } from "./BottomNav";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <SyncBootstrap />
      <AppHeader />
      <div className="scribble-enter mx-auto flex w-full max-w-lg flex-1 flex-col px-4 pb-28 pt-4">
        {children}
      </div>
      <InstallPrompt />
      <BottomNav />
    </div>
  );
}
