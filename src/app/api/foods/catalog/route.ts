import { NextResponse } from "next/server";
import { z } from "zod";

import { getServerAppUser } from "@/lib/auth/app-user-server";
import { catalogFood, syncCatalogFood } from "@/lib/food/catalog-sync";
import { createAdminClient } from "@/lib/supabase/admin";

export const instant = false;

const bodySchema = z.object({ id: z.string().uuid() });

/**
 * Make sure a food the app ships is in the shared `foods` table, so it can be
 * logged. The client only names the food. Every value comes from our own list.
 */
export async function POST(request: Request) {
  const user = await getServerAppUser();
  if (!user || user.mode !== "remote") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  const food = parsed.success ? await catalogFood(parsed.data.id) : null;
  if (!food) return NextResponse.json({ error: "Unknown food" }, { status: 404 });

  try {
    return NextResponse.json({ id: await syncCatalogFood(createAdminClient(), food) });
  } catch (err) {
    console.error("Catalogue food could not be saved", food.name, err);
    return NextResponse.json({ error: "Couldn't save that food on the server." }, { status: 503 });
  }
}
