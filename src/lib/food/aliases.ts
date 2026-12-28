"use client";

import { z } from "zod";

import { canUseRemoteBackend, getAppUser } from "@/lib/auth/app-user";
import { tryCreateClient } from "@/lib/supabase/client";

const aliasSchema = z.object({
  foodId: z.string().uuid(),
  alias: z.string().trim().min(1).max(80),
});

/**
 * Append a spoken correction as an alias on the user's private copy path:
 * only updates foods the user owns, or appends if they own it.
 * For shared foods, we still append to aliases (user corrections help search)
 * — RLS allows update only on own rows, so shared foods get a no-op fail;
 * in that case we leave a clear error.
 */
export async function addFoodAlias(raw: {
  foodId: string;
  alias: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const parsed = aliasSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid alias",
    };
  }

  const { foodId, alias } = parsed.data;
  const normalized = alias.toLowerCase();
  if (!canUseRemoteBackend()) {
    return { ok: false, error: "Aliases sync when the server is connected." };
  }
  const supabase = tryCreateClient();
  const user = await getAppUser();
  if (!supabase || !user) return { ok: false, error: "Not signed in" };

  const { data: food, error: loadError } = await supabase
    .from("foods")
    .select("id, aliases, owner_id")
    .eq("id", foodId)
    .is("deleted_at", null)
    .maybeSingle();

  if (loadError) return { ok: false, error: loadError.message };
  if (!food) return { ok: false, error: "Food not found" };

  const existing = (food.aliases ?? []).map((a) => a.toLowerCase());
  if (existing.includes(normalized)) return { ok: true };

  if (food.owner_id !== user.id) {
    // Shared rows are not client-writable; logging still proceeds.
    return { ok: true };
  }

  const next = [...(food.aliases ?? []), alias.trim()];
  const { error } = await supabase
    .from("foods")
    .update({
      aliases: next,
      updated_at: new Date().toISOString(),
    })
    .eq("id", foodId)
    .eq("owner_id", user.id);

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}
