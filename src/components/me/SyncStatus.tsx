type Props = {
  mode: "local" | "remote";
};

export function SyncStatus({ mode }: Props) {
  const local = mode === "local";
  return (
    <div className="rounded-2xl border border-black/[0.08] bg-fill px-4 py-3 shadow-[0_4px_16px_rgba(0,0,0,0.04)]">
      <p className="font-sans text-xs font-semibold uppercase tracking-widest text-muted">
        {local ? "Local Mode" : "Sync"}
      </p>
      <p className="mt-1 font-sans text-sm text-ink">
        {local
          ? "Data is saved on this device. It will sync when you connect an account."
          : "Signed in. New logs save here first, then sync to your account."}
      </p>
    </div>
  );
}
