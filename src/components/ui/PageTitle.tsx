export function PageTitle({
  children,
  detail,
  aside,
}: {
  children: React.ReactNode;
  detail?: React.ReactNode;
  aside?: React.ReactNode;
}) {
  return (
    <header className="px-1">
      <div className="flex items-center justify-between gap-3">
        <h1 className="min-w-0 text-[34px] font-bold max-[340px]:text-[28px] leading-[1.1] tracking-[-0.035em] text-ink">
          {children}
        </h1>
        {aside}
      </div>
      {detail ? <p className="mt-1 text-[15px] text-muted">{detail}</p> : null}
    </header>
  );
}
