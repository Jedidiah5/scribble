import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";

import { callerKey, overLimit } from "@/lib/security/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";
import { getServerAppUser } from "@/lib/auth/app-user-server";
import { tryCreateClient } from "@/lib/supabase/server";
import { fetchUsdaByFdcId, searchUsdaFoods } from "@/lib/food/usda";

export const instant = false;

const postSchema = z.object({
  fdcId: z.number().int().positive(),
});

function usdaKey(): string | null {
  const key = process.env.USDA_API_KEY?.trim();
  return key || null;
}

/** Search USDA FoodData Central (Foundation / SR Legacy / FNDDS). */
export async function GET(request: Request) {
  const user = await getServerAppUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const key = usdaKey();
  if (!key) {
    console.error("USDA_API_KEY is not configured");
    return NextResponse.json(
      { error: "Online search isn't available right now. Try again in a moment." },
      { status: 503 },
    );
  }

  // The US list allows 1,000 searches an hour for the whole app.
  if (overLimit(`usda:${callerKey(request, user)}`, 30)) {
    return NextResponse.json({ foods: [] }, { status: 429 });
  }

  const q = new URL(request.url).searchParams.get("q")?.trim().slice(0, 80) ?? "";
  if (q.length < 2) {
    return NextResponse.json(
      { error: "Query must be at least 2 characters" },
      { status: 400 },
    );
  }

  try {
    const foods = await searchUsdaFoods(q, key);
    return NextResponse.json({ foods });
  } catch (err) {
    console.error("USDA search failed", err);
    return NextResponse.json(
      { error: "Online search isn't available right now. Try again in a moment." },
      { status: 502 },
    );
  }
}

/** Cache a USDA food into shared `foods` by fdcId (service role). */
export async function POST(request: Request) {
  const user = await getServerAppUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (user.mode === "local") {
    console.info("USDA cache skipped: Local Mode");
    return NextResponse.json(
      { error: "Couldn't save that food on the server." },
      { status: 503 },
    );
  }
  const supabase = await tryCreateClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Scribble's server is not connected." },
      { status: 503 },
    );
  }

  const key = usdaKey();
  if (!key) {
    console.error("USDA_API_KEY is not configured");
    return NextResponse.json(
      { error: "Couldn't save that food on the server." },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = postSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 },
    );
  }

  const sourceRef = `usda:${parsed.data.fdcId}`;
  let admin;
  try {
    admin = createAdminClient();
  } catch (err) {
    console.error("USDA cache admin client unavailable", err);
    return NextResponse.json(
      { error: "Couldn't save that food on the server." },
      { status: 503 },
    );
  }

  const { data: existing, error: findError } = await admin
    .from("foods")
    .select(
      "id, name, brand, aliases, region, source, confidence, kcal_per_100g, protein_per_100g, carbs_per_100g, fat_per_100g, fibre_per_100g, is_recipe",
    )
    .eq("source_ref", sourceRef)
    .is("owner_id", null)
        .is("deleted_at", null)
    .maybeSingle();

  if (findError) {
    console.error("USDA food not saved", findError.message);
    return NextResponse.json({ error: "Couldn\'t save that food on the server." }, { status: 500 });
  }

  if (existing) {
    return NextResponse.json({
      food: {
        id: existing.id,
        name: existing.name,
        brand: existing.brand,
        aliases: existing.aliases ?? [],
        region: existing.region,
        source: existing.source,
        confidence: existing.confidence,
        kcal_per_100g: Number(existing.kcal_per_100g),
        protein_per_100g: Number(existing.protein_per_100g),
        carbs_per_100g: Number(existing.carbs_per_100g),
        fat_per_100g: Number(existing.fat_per_100g),
        fibre_per_100g: Number(existing.fibre_per_100g),
        is_recipe: existing.is_recipe,
      },
      created: false,
    });
  }

  let mapped;
  try {
    mapped = await fetchUsdaByFdcId(parsed.data.fdcId, key);
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "USDA fetch failed",
      },
      { status: 502 },
    );
  }

  if (!mapped) {
    return NextResponse.json(
      { error: "USDA food missing macros or failed Atwater check" },
      { status: 422 },
    );
  }

  const id = randomUUID();
  const { data: inserted, error: insertError } = await admin
    .from("foods")
    .insert({
      id,
      name: mapped.name,
      brand: mapped.brand,
      barcode: null,
      aliases: [],
      region: "US",
      source: "usda",
      source_ref: mapped.source_ref,
      kcal_per_100g: mapped.kcal_per_100g,
      protein_per_100g: mapped.protein_per_100g,
      carbs_per_100g: mapped.carbs_per_100g,
      fat_per_100g: mapped.fat_per_100g,
      fibre_per_100g: mapped.fibre_per_100g,
      confidence: "lab",
      owner_id: null,
      is_recipe: false,
      cooked_yield_g: null,
    })
    .select(
      "id, name, brand, aliases, region, source, confidence, kcal_per_100g, protein_per_100g, carbs_per_100g, fat_per_100g, fibre_per_100g, is_recipe",
    )
    .single();

  if (insertError) {
    if (insertError.code === "23505") {
      const { data: raced } = await admin
        .from("foods")
        .select(
          "id, name, brand, aliases, region, source, confidence, kcal_per_100g, protein_per_100g, carbs_per_100g, fat_per_100g, fibre_per_100g, is_recipe",
        )
        .eq("source_ref", sourceRef)
        .is("owner_id", null)
        .is("deleted_at", null)
        .maybeSingle();
      if (raced) {
        return NextResponse.json({
          food: {
            id: raced.id,
            name: raced.name,
            brand: raced.brand,
            aliases: raced.aliases ?? [],
            region: raced.region,
            source: raced.source,
            confidence: raced.confidence,
            kcal_per_100g: Number(raced.kcal_per_100g),
            protein_per_100g: Number(raced.protein_per_100g),
            carbs_per_100g: Number(raced.carbs_per_100g),
            fat_per_100g: Number(raced.fat_per_100g),
            fibre_per_100g: Number(raced.fibre_per_100g),
            is_recipe: raced.is_recipe,
          },
          created: false,
        });
      }
    }
    console.error("USDA food not saved", insertError.message);
    return NextResponse.json({ error: "Couldn\'t save that food on the server." }, { status: 500 });
  }

  return NextResponse.json({
    food: {
      id: inserted.id,
      name: inserted.name,
      brand: inserted.brand,
      aliases: inserted.aliases ?? [],
      region: inserted.region,
      source: inserted.source,
      confidence: inserted.confidence,
      kcal_per_100g: Number(inserted.kcal_per_100g),
      protein_per_100g: Number(inserted.protein_per_100g),
      carbs_per_100g: Number(inserted.carbs_per_100g),
      fat_per_100g: Number(inserted.fat_per_100g),
      fibre_per_100g: Number(inserted.fibre_per_100g),
      is_recipe: inserted.is_recipe,
    },
    created: true,
  });
}
