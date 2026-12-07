"use server";

import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { inviteRedeemSchema, loginSchema } from "@/lib/auth/schemas";

export type AuthActionResult =
  | { ok: true; message: string }
  | { ok: false; message: string };

async function siteOrigin(): Promise<string> {
  const headerStore = await headers();
  const host = headerStore.get("x-forwarded-host") ?? headerStore.get("host");
  const proto = headerStore.get("x-forwarded-proto") ?? "http";
  if (host) {
    return `${proto}://${host}`;
  }
  return process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
}

export async function requestLoginLink(
  input: unknown,
): Promise<AuthActionResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const origin = await siteOrigin();
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data.email,
    options: {
      shouldCreateUser: false,
      emailRedirectTo: `${origin}/auth/callback`,
    },
  });

  if (error) {
    return {
      ok: false,
      message:
        "No account for that email. Ask for an invite link if you are new to Scribble.",
    };
  }

  return {
    ok: true,
    message: "Check your email for a magic link to sign in.",
  };
}

export async function redeemInvite(input: unknown): Promise<AuthActionResult> {
  const parsed = inviteRedeemSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { email, code } = parsed.data;
  const admin = createAdminClient();

  const { data: invite, error: inviteError } = await admin
    .from("invites")
    .select("id, code, used_by, expires_at, deleted_at")
    .eq("code", code)
    .is("deleted_at", null)
    .maybeSingle();

  if (inviteError) {
    return { ok: false, message: "Could not check invite. Try again." };
  }

  if (!invite) {
    return { ok: false, message: "That invite code is not valid." };
  }

  if (invite.used_by) {
    return { ok: false, message: "That invite has already been used." };
  }

  if (invite.expires_at && new Date(invite.expires_at) <= new Date()) {
    return { ok: false, message: "That invite has expired." };
  }

  const origin = await siteOrigin();
  const { error } = await admin.auth.admin.inviteUserByEmail(email, {
    redirectTo: `${origin}/auth/callback`,
    data: { invite_code: code },
  });

  if (error) {
    const msg = error.message.toLowerCase();
    if (msg.includes("already") || msg.includes("registered")) {
      return {
        ok: false,
        message: "That email already has an account. Use Log in instead.",
      };
    }
    return { ok: false, message: "Could not send invite email. Try again." };
  }

  return {
    ok: true,
    message: "Check your email for a link to join Scribble.",
  };
}
