export function DemoNote({ children }: { children: React.ReactNode }) {
  return (
    <p className="pointer-events-none absolute inset-x-0 bottom-2 flex justify-center font-sans text-xs text-muted">
      <span className="rounded-full bg-card/90 px-2.5 py-1">{children}</span>
    </p>
  );
}
