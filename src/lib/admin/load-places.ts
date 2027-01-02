import "server-only";

import { tryCreateClient } from "@/lib/supabase/server";

import { groupPlaces } from "./places";

/** Null when the database cannot answer yet. The function itself checks for an admin. */
export async function loadAdminPlaces(): Promise<ReturnType<typeof groupPlaces> | null> {
  const supabase = await tryCreateClient();
  if (!supabase) return null;
  const { data, error } = await supabase.rpc("admin_places");
  if (error) {
    console.info("Admin places failed", error.message);
    return null;
  }
  try {
    return groupPlaces(data);
  } catch {
    return null;
  }
}
