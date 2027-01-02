import { InstallPrompt } from "@/components/pwa/InstallPrompt";
import { SyncBootstrap } from "@/components/pwa/SyncBootstrap";
import { PlaceRecorder } from "@/components/me/PlaceRecorder";
import { NoteOpened } from "@/components/ui/OpeningScreen";
import { AppHeader } from "./AppHeader";
import { TabBar } from "./TabBar";

export function AppShell({
  training,
  children,
}: {
  training: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-full flex-1 flex-col overflow-x-clip">
      <SyncBootstrap />
      <PlaceRecorder />
      <NoteOpened />
      <AppHeader />
      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col px-4 pb-36 pt-1">
        {children}
      </div>
      <InstallPrompt />
      <TabBar training={training} />
    </div>
  );
}
