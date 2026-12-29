type Props = {
  mode: "local" | "remote";
};

export function SyncStatus({ mode }: Props) {
  const local = mode === "local";
  return (
    <p className="px-5 text-[13px] text-muted">
      {local
        ? "Saved on this device only. Create an account to sync it."
        : "Signed in. Logs save on this device first, then sync."}
    </p>
  );
}
