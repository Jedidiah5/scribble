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
    <header className="flex items-end justify-between gap-3 px-1">
      <div className="min-w-0">
        <h1 className="text-[34px] font-bold leading-[1.1] tracking-[-0.035em] text-ink">
          {children}
        </h1>
        {detail ? <p className="mt-1 text-[15px] text-muted">{detail}</p> : null}
      </div>
      {aside}
    </header>
  );
}
