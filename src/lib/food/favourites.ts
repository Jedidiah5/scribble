"use client";

import { canUseRemoteBackend, getAppUser } from "@/lib/auth/app-user";
import { randomUUID } from "@/lib/id";
import { tryCreateClient } from "@/lib/supabase/client";

export async function isFavourite(foodId: string): Promise<boolean> {
  const supabase = canUseRemoteBackend() ? tryCreateClient() : null;
  const user = await getAppUser();
  if (!supabase || !user) return false;
  const { data } = await supabase
    .from("favourites")
    .select("id")
    .eq("user_id", user.id)
    .eq("food_id", foodId)
    .is("deleted_at", null)
    .maybeSingle();
  return data != null;
}

export type ToggleFavouriteResult =
  | { ok: true; favourited: boolean }
  | { ok: false; error: string };

/**
 * Star / unstar a food.
 * Hard-deletes on unstar so the unique (user_id, food_id) can be re-inserted
 * (RLS hides soft-deleted rows from select).
 */
export async function toggleFavourite(
  foodId: string,
): Promise<ToggleFavouriteResult> {
  if (!canUseRemoteBackend()) {
    return { ok: false, error: "Favourites sync when the server is connected." };
  }
  const supabase = tryCreateClient();
  const user = await getAppUser();
  if (!supabase || !user) return { ok: false, error: "Not signed in" };

  const { data: existing, error: findError } = await supabase
    .from("favourites")
    .select("id")
    .eq("user_id", user.id)
    .eq("food_id", foodId)
    .is("deleted_at", null)
    .maybeSingle();

  if (findError) return { ok: false, error: findError.message };

  if (existing) {
    const { error } = await supabase
      .from("favourites")
      .delete()
      .eq("id", existing.id);
    if (error) return { ok: false, error: error.message };
    return { ok: true, favourited: false };
  }

  const { error } = await supabase.from("favourites").insert({
    id: randomUUID(),
    user_id: user.id,
    food_id: foodId,
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true, favourited: true };
}
