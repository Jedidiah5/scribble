import { NextResponse } from "next/server";

import { deleteAccount } from "@/lib/account/delete-account";
import { createAdminClient } from "@/lib/supabase/admin";
import { tryCreateClient } from "@/lib/supabase/server";

export const instant = false;

const FAILED = "Your account could not be deleted. Try again, or email us.";

/** Deletes the signed-in person's own account. Nobody else's can be named. */
export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || new URL(origin).host !== request.headers.get("host")) {
    return NextResponse.json({ error: "Not allowed" }, { status: 403 });
  }

  const supabase = await tryCreateClient();
  // Asks the auth server, not just the token, because this cannot be undone.
  const { data } = supabase ? await supabase.auth.getUser() : { data: { user: null } };
  if (!data.user) return NextResponse.json({ error: "Sign in again first." }, { status: 401 });

  try {
    await deleteAccount(createAdminClient(), data.user.id);
  } catch (err) {
    console.error("Account not deleted", err);
    return NextResponse.json({ error: FAILED }, { status: 503 });
  }
  return NextResponse.json({ ok: true });
}
