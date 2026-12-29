import { Wordmark } from "@/components/brand/BrandMark";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";

export default function ResetPasswordPage() {
  return (
    <section className="flex flex-col gap-6">
      <header>
        <Wordmark />
        <h1 className="mt-4 font-sans text-3xl font-semibold tracking-tight tabular-nums text-ink">Set a new password</h1>
        <p className="mt-2 font-sans text-sm text-muted">
          Choose a password with at least 8 characters.
        </p>
      </header>
      <div className="glass rounded-2xl p-5">
        <ResetPasswordForm />
      </div>
    </section>
  );
}
