/**
 * Rule-based voice transcript → food log candidates.
 * Split on "and" / commas; pull quantity + portion words; leave the rest as a food query.
 */

export const PORTION_WORDS = [
  "cooking spoon",
  "serving spoon",
  "derica",
  "wrap",
  "ball",
  "piece",
  "cup",
  "scoop",
  "bowl",
  "slice",
  "handful",
] as const;

export type VoiceQuantity =
  | { kind: "grams"; grams: number }
  | { kind: "portion"; count: number; unit: string }
  | { kind: "unknown" };

export type VoiceSegment = {
  raw: string;
  foodQuery: string;
  quantity: VoiceQuantity;
};

const NUMBER_WORDS: Record<string, number> = {
  a: 1,
  an: 1,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  half: 0.5,
};

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[.]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Split transcript into item phrases. */
export function splitVoiceItems(transcript: string): string[] {
  const cleaned = normalize(transcript);
  if (!cleaned) return [];
  return cleaned
    .split(/\s*(?:,|;|\band\b|\bplus\b|\bwith\b)\s*/i)
    .map((s) => s.trim())
    .filter(Boolean);
}

function parseLeadingQuantity(phrase: string): {
  quantity: VoiceQuantity;
  rest: string;
} {
  const rest = phrase.trim();

  // 200g / 200 g / 200 grams
  const grams = rest.match(
    /^(?:(\d+(?:\.\d+)?)\s*(?:g|grams?|grammes?)|(?:(\d+(?:\.\d+)?)\s*kg))\b\s*(.*)$/i,
  );
  if (grams) {
    if (grams[1]) {
      return {
        quantity: { kind: "grams", grams: Number(grams[1]) },
        rest: (grams[3] ?? "").trim(),
      };
    }
    if (grams[2]) {
      return {
        quantity: { kind: "grams", grams: Number(grams[2]) * 1000 },
        rest: (grams[3] ?? "").trim(),
      };
    }
  }

  // of X after quantity: "2 wraps of egusi" handled below
  // number / number-word + portion word
  for (const unit of PORTION_WORDS) {
    const escaped = unit.replace(/\s+/g, "\\s+");
    const re = new RegExp(
      `^(?:(\\d+(?:\\.\\d+)?)|(${Object.keys(NUMBER_WORDS).join("|")}))\\s+(${escaped})s?(?:\\s+of)?\\s*(.*)$`,
      "i",
    );
    const m = rest.match(re);
    if (m) {
      const count = m[1]
        ? Number(m[1])
        : NUMBER_WORDS[m[2]!.toLowerCase()] ?? 1;
      return {
        quantity: { kind: "portion", count, unit },
        rest: (m[4] ?? "").trim(),
      };
    }
  }

  // "a wrap of …" / "wrap of …"
  for (const unit of PORTION_WORDS) {
    const escaped = unit.replace(/\s+/g, "\\s+");
    const re = new RegExp(
      `^(?:(?:a|an|one)\\s+)?(${escaped})s?(?:\\s+of)?\\s+(.*)$`,
      "i",
    );
    const m = rest.match(re);
    if (m) {
      return {
        quantity: { kind: "portion", count: 1, unit },
        rest: (m[2] ?? "").trim(),
      };
    }
  }

  // trailing grams: "jollof 200g"
  const trailing = rest.match(/^(.*?)\s+(\d+(?:\.\d+)?)\s*(?:g|grams?)\s*$/i);
  if (trailing) {
    return {
      quantity: { kind: "grams", grams: Number(trailing[2]) },
      rest: (trailing[1] ?? "").trim(),
    };
  }

  return { quantity: { kind: "unknown" }, rest };
}

export function parseVoiceSegment(phrase: string): VoiceSegment {
  const raw = phrase.trim();
  const { quantity, rest } = parseLeadingQuantity(normalize(raw));
  // strip leading "of "
  const foodQuery = rest.replace(/^of\s+/i, "").trim() || normalize(raw);
  return { raw, foodQuery, quantity };
}

export function parseVoiceTranscript(transcript: string): VoiceSegment[] {
  return splitVoiceItems(transcript).map(parseVoiceSegment);
}
