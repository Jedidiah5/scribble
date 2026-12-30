import { z } from "zod";

export const WELCOME_EMAIL_FROM = "Enesi from Scribble <hello@getscribble.fit>";
export const WELCOME_EMAIL_REPLY_TO = "jedidiahonotu@gmail.com";
export const WELCOME_EMAIL_SUBJECT = "Welcome to Scribble";
export const WELCOME_EMAIL_APP_URL = "https://getscribble.fit";

const resendSuccessSchema = z.object({
  id: z.string().min(1),
});

const resendErrorSchema = z.object({
  message: z.string().optional(),
  name: z.string().optional(),
  statusCode: z.number().optional(),
});

export type WelcomeEmailUser = {
  id: string;
  mode: "local" | "remote";
};

export type WelcomeEmailRecipient = {
  email: string;
  displayName: string | null;
};

export type WelcomeClaimResult =
  | "claimed"
  | "already"
  | "no-profile"
  | "missing-column";

export type WelcomeEmailDeps = {
  apiKey: string | undefined;
  loadRecipient: (userId: string) => Promise<WelcomeEmailRecipient | null>;
  claimSlot: (userId: string, sentAt: string) => Promise<WelcomeClaimResult>;
  releaseSlot: (userId: string) => Promise<void>;
  send: (input: {
    apiKey: string;
    to: string;
    displayName: string | null;
    userId: string;
  }) => Promise<boolean>;
  log: (message: string, detail?: unknown) => void;
  now?: () => Date;
};

export type WelcomeEmailOutcome =
  | "sent"
  | "skipped-local"
  | "skipped-no-key"
  | "skipped-no-email"
  | "skipped-already"
  | "skipped-no-profile"
  | "skipped-missing-column"
  | "failed";

export function isMissingWelcomeEmailColumn(error: {
  code?: string;
  message?: string;
} | null): boolean {
  if (!error) return false;
  const code = error.code ?? "";
  const message = (error.message ?? "").toLowerCase();
  return (
    code === "42703" ||
    code === "PGRST204" ||
    message.includes("welcome_email_sent_at")
  );
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function greetingName(displayName: string | null): string | null {
  const trimmed = displayName?.trim() ?? "";
  return trimmed.length > 0 ? trimmed : null;
}

export function welcomeEmailText(displayName: string | null): string {
  const name = greetingName(displayName);
  const hello = name ? `Hi ${name},` : "Hi,";

  return [
    hello,
    "",
    "I'm Enesi, and I built Scribble so logging food and training stays simple.",
    "",
    "Here's what you can do:",
    "- Log workouts set by set, with exercise demos",
    "- Track food, including Nigerian and UK meals, and scan barcodes",
    "- Track weight, waist, and steps",
    "",
    "Tip: add Scribble to your Home Screen so it opens like an app.",
    "",
    "If you have feedback, just reply to this email. I read every note.",
    "",
    `Open Scribble: ${WELCOME_EMAIL_APP_URL}`,
    "",
    "Enesi",
    "Scribble",
  ].join("\n");
}

export function welcomeEmailHtml(displayName: string | null): string {
  const name = greetingName(displayName);
  const hello = name ? `Hi ${escapeHtml(name)},` : "Hi,";

  return `<!DOCTYPE html>
<html lang="en" dir="ltr">
  <head>
    <meta charset="utf-8" />
    <title>${WELCOME_EMAIL_SUBJECT}</title>
  </head>
  <body style="margin:0;padding:0;background:#ffffff;color:#0B0B0C;">
    <div lang="en" dir="ltr" style="margin:0 auto;max-width:560px;padding:32px 24px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;font-size:16px;line-height:1.5;color:#0B0B0C;background:#ffffff;">
      <h1 style="margin:0 0 16px;font-size:24px;line-height:1.25;font-weight:700;color:#0B0B0C;">Welcome to Scribble</h1>
      <p style="margin:0 0 16px;">${hello}</p>
      <p style="margin:0 0 16px;">I'm Enesi, and I built Scribble so logging food and training stays simple.</p>
      <p style="margin:0 0 8px;">Here's what you can do:</p>
      <ul style="margin:0 0 16px;padding-left:20px;">
        <li>Log workouts set by set, with exercise demos</li>
        <li>Track food, including Nigerian and UK meals, and scan barcodes</li>
        <li>Track weight, waist, and steps</li>
      </ul>
      <p style="margin:0 0 16px;">Tip: add Scribble to your Home Screen so it opens like an app.</p>
      <p style="margin:0 0 16px;">If you have feedback, just reply to this email. I read every note.</p>
      <p style="margin:0 0 24px;"><a href="${WELCOME_EMAIL_APP_URL}" style="color:#0B0B0C;">Open Scribble</a></p>
      <p style="margin:0;">Enesi<br />Scribble</p>
    </div>
  </body>
</html>`;
}

export async function sendWelcomeEmailViaResend(input: {
  apiKey: string;
  to: string;
  displayName: string | null;
  userId: string;
}): Promise<boolean> {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${input.apiKey}`,
      "Content-Type": "application/json",
      "Idempotency-Key": `welcome-email/${input.userId}`,
    },
    body: JSON.stringify({
      from: WELCOME_EMAIL_FROM,
      to: [input.to],
      reply_to: [WELCOME_EMAIL_REPLY_TO],
      subject: WELCOME_EMAIL_SUBJECT,
      html: welcomeEmailHtml(input.displayName),
      text: welcomeEmailText(input.displayName),
    }),
  });

  const payload: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    resendErrorSchema.safeParse(payload);
    return false;
  }

  return resendSuccessSchema.safeParse(payload).success;
}

/**
 * Send the welcome email once. Never throws.
 * Local Mode users are skipped. Concurrent callers race on the DB claim.
 */
export async function sendWelcomeEmailOnce(
  user: WelcomeEmailUser,
  deps: WelcomeEmailDeps,
): Promise<WelcomeEmailOutcome> {
  try {
    if (user.mode === "local") return "skipped-local";

    const apiKey = deps.apiKey?.trim() ?? "";
    if (!apiKey) {
      deps.log("Welcome email skipped: RESEND_API_KEY is missing.");
      return "skipped-no-key";
    }

    const recipient = await deps.loadRecipient(user.id);
    const email = recipient?.email.trim() ?? "";
    if (!recipient || !email) {
      deps.log("Welcome email skipped: user has no email address.");
      return "skipped-no-email";
    }

    const sentAt = (deps.now ?? (() => new Date()))().toISOString();
    const claim = await deps.claimSlot(user.id, sentAt);

    if (claim === "missing-column") {
      deps.log(
        "Welcome email skipped: profiles.welcome_email_sent_at is not available yet.",
      );
      return "skipped-missing-column";
    }
    if (claim === "no-profile") return "skipped-no-profile";
    if (claim === "already") return "skipped-already";

    const sent = await deps.send({
      apiKey,
      to: email,
      displayName: recipient.displayName,
      userId: user.id,
    });

    if (!sent) {
      await deps.releaseSlot(user.id);
      deps.log("Welcome email failed to send; slot released for retry.");
      return "failed";
    }

    return "sent";
  } catch (error) {
    deps.log("Welcome email skipped after an unexpected error.", error);
    return "failed";
  }
}
