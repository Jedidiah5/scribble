import Link from "next/link";

export default function InviteIndexPage() {
  return (
    <section className="flex flex-col gap-4">
      <h1 className="font-display text-3xl text-ink">Need an invite?</h1>
      <p className="font-sans text-sm text-muted">
        Scribble is invite-only. Ask a friend for their invite link, which looks
        like <span className="text-ink">/invite/your-code</span>.
      </p>
      <Link
        href="/login"
        className="font-sans text-sm text-tomato underline underline-offset-2"
      >
        Already have an account? Log in
      </Link>
    </section>
  );
}
