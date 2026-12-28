"use server";

/** Invite redemption is retired. Old links redirect to open sign-up. */
export type AuthActionResult =
  | { ok: true; message: string }
  | { ok: false; message: string };

export async function redeemInvite(): Promise<AuthActionResult> {
  return {
    ok: false,
    message: "Invites are no longer required. Create an account from the sign-up screen.",
  };
}
