"use client";

import { canUseRemoteBackend } from "@/lib/auth/app-user";
import { searchLocalFoods } from "@/lib/local/catalog";
import { tryCreateClient } from "@/lib/supabase/client";
import { fetchPortionsForUser } from "./portions";
import {
  parseVoiceTranscript,
  type VoiceQuantity,
  type VoiceSegment,
} from "./parse-voice";
import { searchFoods } from "./search";
import type { FoodSummary } from "./types";

export type VoiceCandidate = {
  segment: VoiceSegment;
  food: FoodSummary | null;
  suggestions: FoodSummary[];
  grams: number | null;
  portionLabel: string | null;
};

async function gramsFromQuantity(
  foodId: string,
  quantity: VoiceQuantity,
): Promise<{ grams: number | null; portionLabel: string | null }> {
  if (quantity.kind === "grams") {
    return { grams: quantity.grams, portionLabel: `${quantity.grams} g` };
  }
  if (quantity.kind === "portion") {
    const portions = await fetchPortionsForUser(foodId);
    const match = portions.find(
      (p) => p.unit_name.toLowerCase() === quantity.unit.toLowerCase(),
    );
    if (match) {
      return {
        grams: match.grams * quantity.count,
        portionLabel:
          quantity.count === 1
            ? match.unit_name
            : `${quantity.count} × ${match.unit_name}`,
      };
    }
    return {
      grams: null,
      portionLabel: `${quantity.count} × ${quantity.unit}`,
    };
  }
  return { grams: null, portionLabel: null };
}

export async function resolveVoiceTranscript(
  transcript: string,
  userId: string,
): Promise<VoiceCandidate[]> {
  const supabase = canUseRemoteBackend() ? tryCreateClient() : null;
  const segments = parseVoiceTranscript(transcript);
  const out: VoiceCandidate[] = [];

  for (const segment of segments) {
    const suggestions = supabase
      ? await searchFoods(supabase, userId, segment.foodQuery, 5)
      : await searchLocalFoods(segment.foodQuery, 5);
    const food = suggestions[0] ?? null;
    let grams: number | null = null;
    let portionLabel: string | null = null;
    if (food) {
      const resolved = await gramsFromQuantity(food.id, segment.quantity);
      grams = resolved.grams;
      portionLabel = resolved.portionLabel;
      if (grams == null && segment.quantity.kind === "unknown") {
        grams = 100;
        portionLabel = "100 g (default)";
      }
    }
    out.push({ segment, food, suggestions, grams, portionLabel });
  }

  return out;
}

export async function resolveCandidateWithFood(
  candidate: VoiceCandidate,
  food: FoodSummary,
): Promise<VoiceCandidate> {
  const resolved = await gramsFromQuantity(food.id, candidate.segment.quantity);
  let grams = resolved.grams;
  let portionLabel = resolved.portionLabel;
  if (grams == null && candidate.segment.quantity.kind === "unknown") {
    grams = 100;
    portionLabel = "100 g (default)";
  }
  return {
    ...candidate,
    food,
    grams,
    portionLabel,
  };
}
