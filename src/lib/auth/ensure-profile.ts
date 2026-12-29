import type { tryCreateClient } from "@/lib/supabase/client";

type BrowserClient = NonNullable<ReturnType<typeof tryCreateClient>>;

/** Safety net if the signup trigger has not written the profile row yet. */
export async function ensureRemoteProfile(
  supabase: BrowserClient,
): Promise<void> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  const { data: existing } = await supabase
    .from("profiles")
    .select("id, display_name")
    .eq("id", user.id)
    .maybeSingle();

  const displayName =
    (typeof user.user_metadata?.display_name === "string" &&
      user.user_metadata.display_name) ||
    (typeof user.user_metadata?.full_name === "string" &&
      user.user_metadata.full_name) ||
    (typeof user.user_metadata?.name === "string" && user.user_metadata.name) ||
    null;

  if (!existing) {
    await supabase.from("profiles").insert({
      id: user.id,
      display_name: displayName,
    });
    return;
  }

  if (!existing.display_name && displayName) {
    await supabase
      .from("profiles")
      .update({ display_name: displayName })
      .eq("id", user.id);
  }
}
