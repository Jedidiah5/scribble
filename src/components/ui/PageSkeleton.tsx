/** Quiet placeholder with the same rhythm as a real page. */
export function PageSkeleton({ label }: { label: string }) {
  return (
    <div role="status" className="fade-in flex flex-1 flex-col gap-4">
      <span className="sr-only">{label}</span>
      <div className="skeleton h-10 w-40 !rounded-2xl" />
      <div className="skeleton h-72" />
      <div className="skeleton h-14" />
      <div className="skeleton h-40" />
    </div>
  );
}
