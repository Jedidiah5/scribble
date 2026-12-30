import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

import {
  isMissingWelcomeEmailColumn,
  sendWelcomeEmailOnce,
  sendWelcomeEmailViaResend,
  type WelcomeClaimResult,
  type WelcomeEmailUser,
} from "./welcome";

function logWelcome(message: string, detail?: unknown) {
  if (detail === undefined) {
    console.info(message);
    return;
  }
  console.info(message, detail);
}

async function claimWelcomeSlot(
  userId: string,
  sentAt: string,
): Promise<WelcomeClaimResult> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("profiles")
    .update({ welcome_email_sent_at: sentAt })
    .eq("id", userId)
    .is("welcome_email_sent_at", null)
    .select("id")
    .maybeSingle();

  if (error) {
    if (isMissingWelcomeEmailColumn(error)) return "missing-column";
    throw error;
  }

  if (data?.id) return "claimed";

  const existing = await admin
    .from("profiles")
    .select("id, welcome_email_sent_at")
    .eq("id", userId)
    .maybeSingle();

  if (existing.error) {
    if (isMissingWelcomeEmailColumn(existing.error)) return "missing-column";
    throw existing.error;
  }

  if (!existing.data) return "no-profile";
  return "already";
}

async function releaseWelcomeSlot(userId: string): Promise<void> {
  const admin = createAdminClient();
  const { error } = await admin
    .from("profiles")
    .update({ welcome_email_sent_at: null })
    .eq("id", userId);

  if (error && !isMissingWelcomeEmailColumn(error)) {
    throw error;
  }
}

async function loadWelcomeRecipient(userId: string) {
  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.getUserById(userId);
  if (error) throw error;

  const email = data.user?.email?.trim() ?? "";
  if (!email) return null;

  const profile = await admin
    .from("profiles")
    .select("display_name")
    .eq("id", userId)
    .maybeSingle();

  if (profile.error && !isMissingWelcomeEmailColumn(profile.error)) {
    throw profile.error;
  }

  return {
    email,
    displayName: profile.data?.display_name ?? null,
  };
}

async function alreadySentOrUnavailable(userId: string): Promise<boolean> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("profiles")
    .select("welcome_email_sent_at")
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    if (isMissingWelcomeEmailColumn(error)) {
      logWelcome(
        "Welcome email skipped: profiles.welcome_email_sent_at is not available yet.",
      );
      return true;
    }
    throw error;
  }

  return Boolean(data?.welcome_email_sent_at);
}

/** Fire-and-forget safe: never throws, never blocks sign-in. */
export async function maybeSendWelcomeEmail(
  user: WelcomeEmailUser,
): Promise<void> {
  try {
    if (user.mode === "local") return;
    if (!process.env.RESEND_API_KEY?.trim()) {
      logWelcome("Welcome email skipped: RESEND_API_KEY is missing.");
      return;
    }
    if (await alreadySentOrUnavailable(user.id)) return;

    await sendWelcomeEmailOnce(user, {
      apiKey: process.env.RESEND_API_KEY,
      loadRecipient: loadWelcomeRecipient,
      claimSlot: claimWelcomeSlot,
      releaseSlot: releaseWelcomeSlot,
      send: sendWelcomeEmailViaResend,
      log: logWelcome,
    });
  } catch (error) {
    logWelcome("Welcome email skipped after an unexpected error.", error);
  }
}
