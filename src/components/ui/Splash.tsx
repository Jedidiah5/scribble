/** What you see while Scribble opens. Plain HTML, so it shows before any code has loaded. */
export function Splash() {
  return (
    <div role="status" className="splash fixed inset-0 z-50 flex flex-col items-center justify-center bg-paper">
      <span className="sr-only">Opening Scribble</span>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/scribby.svg" alt="" width={156} height={156} fetchPriority="high" className="splash-ball" />
      <p aria-hidden="true" className="mt-5 text-[38px] font-bold leading-none tracking-[-0.05em] text-ink">
        Scribble
      </p>
    </div>
  );
}
