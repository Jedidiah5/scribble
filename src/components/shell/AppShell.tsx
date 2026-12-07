import { BottomNav } from "./BottomNav";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col px-4 pb-24 pt-6">
        {children}
      </div>
      <BottomNav />
    </div>
  );
}
