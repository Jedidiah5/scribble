import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/types/database";

type Admin = SupabaseClient<Database>;

/**
 * Removes a person and everything they saved. Their own foods and exercises go
 * before the account does, so they can never be left behind as shared ones.
 */
export async function deleteAccount(admin: Admin, userId: string): Promise<void> {
  const steps = [
    () => admin.from("workouts").delete().eq("user_id", userId),
    () => admin.from("routines").delete().eq("user_id", userId),
    () => admin.from("food_combos").delete().eq("user_id", userId),
    () => admin.from("food_logs").delete().eq("user_id", userId),
    // Recipes first: their ingredient rows hold on to the foods in them.
    () => admin.from("foods").delete().eq("owner_id", userId).eq("is_recipe", true),
    () => admin.from("foods").delete().eq("owner_id", userId),
    () => admin.from("exercises").delete().eq("owner_id", userId),
    () => admin.from("events").delete().eq("user_id", userId),
  ];
  for (const step of steps) {
    const { error } = await step();
    if (error) throw new Error(error.message);
  }
  const { error } = await admin.auth.admin.deleteUser(userId);
  if (error) throw new Error(error.message);
}
