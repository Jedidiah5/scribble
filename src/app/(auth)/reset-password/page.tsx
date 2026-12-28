import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";

export default function ResetPasswordPage() {
  return (
    <section className="flex flex-col gap-6">
      <header>
        <p className="font-hand text-4xl font-bold text-ink underline decoration-tomato decoration-2 underline-offset-4">
          scribble
        </p>
        <h1 className="mt-4 font-display text-3xl text-ink">Set a new password</h1>
        <p className="mt-2 font-sans text-sm text-muted">
          Choose a password with at least 8 characters.
        </p>
      </header>
      <div className="rounded-sm border-[1.5px] border-ink bg-card p-5 shadow-[3px_3px_0_0_var(--ink)]">
        <ResetPasswordForm />
      </div>
    </section>
  );
}
