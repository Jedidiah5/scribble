"use client";

import { canUseRemoteBackend } from "@/lib/auth/app-user";
import { keepCountryFood, searchLocalFoods } from "@/lib/local/catalog";
import { homeRegions, listsFor } from "@/lib/local/country-foods";
import { isCloseMatch } from "@/lib/local/search-rank";
import { readCountry } from "@/lib/profile/country";
import { tryCreateClient } from "@/lib/supabase/client";
import { amountFor, findVoiceFoods, type VoiceLookups } from "./match-voice";
import { parseVoiceTranscript, type VoiceSegment } from "./parse-voice";
import { fetchPortionsForUser } from "./portions";
import { searchFoods } from "./search";
import { hitsElsewhere } from "./server-catalog";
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
    search: async (query, limit) => {
      const foods = await (supabase
        ? searchFoods(supabase, userId, query, limit)
        : searchLocalFoods(query, limit));
      if (foods.some((food) => isCloseMatch(food, query))) return foods;
      // Not a food from home, so try the other countries.
      const others = (await hitsElsewhere(query, 5).catch(() => [])).filter((food) => isCloseMatch(food, query));
      if (!supabase) await Promise.all(others.map((food) => keepCountryFood(food.id)));
      return [...others, ...foods];
    },
    portions: fetchPortionsForUser,
    // Nigerian and British foods already share the everyday names.
    home: listsFor(readCountry()).length > 0 ? homeRegions(readCountry()) : [],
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
