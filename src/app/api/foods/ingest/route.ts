import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";

import { ingestFoodSchema } from "@/lib/food/ingest-schema";
import { macrosWithinAtwater } from "@/lib/food/sanity";
import { getServerAppUser } from "@/lib/auth/app-user-server";
import { createAdminClient } from "@/lib/supabase/admin";

export const instant = false;

/**
 * Cache an external / label food into shared `foods` (service role).
 * Requires a signed-in user. Upserts by barcode so a second scan is local-only.
 */
export async function POST(request: Request) {
  const user = await getServerAppUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (user.mode === "local") {
    console.info("Food ingest skipped: Local Mode");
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

  const parsed = ingestFoodSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 },
    );
  }

  const input = parsed.data;
  const macros = {
    kcal_per_100g: input.kcal_per_100g,
    protein_per_100g: input.protein_per_100g,
    carbs_per_100g: input.carbs_per_100g,
    fat_per_100g: input.fat_per_100g,
  };

  if (!macrosWithinAtwater(macros)) {
    return NextResponse.json(
      {
        error:
          "kcal must be within 15% of 4×protein + 4×carbs + 9×fat (Atwater check)",
      },
      { status: 422 },
    );
  }

  const source =
    input.source === "label" || input.source === "user" ? "user" : input.source;

  // Map "label" confidence with off/usda/user source — schema allows off|usda|user|recipe
  const dbSource = source === "off" || source === "usda" ? source : "user";

  let admin;
  try {
    admin = createAdminClient();
  } catch (err) {
    console.error("Food ingest admin client unavailable", err);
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
    .eq("barcode", input.barcode)
    .is("deleted_at", null)
    .maybeSingle();

  if (findError) {
    return NextResponse.json({ error: findError.message }, { status: 500 });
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

  const id = randomUUID();
  const { data: inserted, error: insertError } = await admin
    .from("foods")
    .insert({
      id,
      name: input.name,
      brand: input.brand ?? null,
      barcode: input.barcode,
      aliases: [],
      region: input.region,
      source: dbSource,
      source_ref: input.source_ref,
      kcal_per_100g: input.kcal_per_100g,
      protein_per_100g: input.protein_per_100g,
      carbs_per_100g: input.carbs_per_100g,
      fat_per_100g: input.fat_per_100g,
      fibre_per_100g: input.fibre_per_100g,
      confidence: input.confidence,
      owner_id: null,
      is_recipe: false,
      cooked_yield_g: null,
    })
    .select(
      "id, name, brand, aliases, region, source, confidence, kcal_per_100g, protein_per_100g, carbs_per_100g, fat_per_100g, fibre_per_100g, is_recipe",
    )
    .single();

  if (insertError) {
    // Race: another request inserted the same barcode
    if (insertError.code === "23505") {
      const { data: raced } = await admin
        .from("foods")
        .select(
          "id, name, brand, aliases, region, source, confidence, kcal_per_100g, protein_per_100g, carbs_per_100g, fat_per_100g, fibre_per_100g, is_recipe",
        )
        .eq("barcode", input.barcode)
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
    return NextResponse.json({ error: insertError.message }, { status: 500 });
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
