import { NextResponse } from "next/server";
import { z } from "zod";

import { getServerAppUser } from "@/lib/auth/app-user-server";
import { placeOf } from "@/lib/profile/place";
import { tryCreateClient } from "@/lib/supabase/server";

export const instant = false;

const bodySchema = z.object({ country: z.enum(["NG", "UK", "US", "CA", "OTHER"]) });

/** Saves the country and state someone is in, for the totals in admin. */
export async function POST(request: Request) {
  const user = await getServerAppUser();
  const supabase = user?.mode === "remote" ? await tryCreateClient() : null;
  if (!user || !supabase) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Unknown country" }, { status: 400 });

  const place = placeOf(parsed.data.country, {
    country: request.headers.get("x-vercel-ip-country"),
    region: request.headers.get("x-vercel-ip-country-region"),
  });
  const { error } = await supabase.from("profiles").update(place).eq("id", user.id);
  if (error) {
    console.info("Place not saved", error.message);
    return NextResponse.json({ error: "Couldn't save your country." }, { status: 503 });
  }
  return NextResponse.json({ ok: true });
}
