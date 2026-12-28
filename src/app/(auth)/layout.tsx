export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="scribble-enter mx-auto flex min-h-full w-full max-w-md flex-1 flex-col justify-center px-4 py-10">
      {children}
    </div>
  );
}
