"use client";

import { canUseRemoteBackend } from "@/lib/auth/app-user";
import { searchLocalFoods } from "@/lib/local/catalog";
import { homeRegions } from "@/lib/local/country-foods";
import { readCountry } from "@/lib/profile/country";
import { tryCreateClient } from "@/lib/supabase/client";
import { amountFor, findVoiceFoods, type VoiceLookups } from "./match-voice";
import { parseVoiceTranscript, type VoiceSegment } from "./parse-voice";
import { fetchPortionsForUser } from "./portions";
import { searchFoods } from "./search";
import type { FoodSummary } from "./types";

export type VoiceCandidate = {
  segment: VoiceSegment;
  food: FoodSummary | null;
  suggestions: FoodSummary[];
  grams: number | null;
  portionLabel: string | null;
  /** The weight is a typical size, so the user should check it. */
  estimated: boolean;
};

function lookupsFor(userId: string): VoiceLookups {
  const supabase = canUseRemoteBackend() ? tryCreateClient() : null;
  return {
    search: (query, limit) =>
      supabase ? searchFoods(supabase, userId, query, limit) : searchLocalFoods(query, limit),
    portions: fetchPortionsForUser,
    home: homeRegions(readCountry()),
  };
}

export async function resolveVoiceTranscript(
  transcript: string,
  userId: string,
): Promise<VoiceCandidate[]> {
  const lookups = lookupsFor(userId);
  return Promise.all(
    parseVoiceTranscript(transcript).map(async (segment) => {
      const { food, suggestions } = await findVoiceFoods(segment.foodQuery, lookups);
      const amount = food ? await amountFor(food, segment, lookups) : null;
      return {
        segment,
        food,
        suggestions,
        grams: amount?.grams ?? null,
        portionLabel: amount?.portionLabel ?? null,
        estimated: amount?.estimated ?? false,
      };
    }),
  );
}

export async function resolveCandidateWithFood(
  candidate: VoiceCandidate,
  food: FoodSummary,
): Promise<VoiceCandidate> {
  const amount = await amountFor(food, candidate.segment, { portions: fetchPortionsForUser });
  return { ...candidate, food, ...amount };
}
