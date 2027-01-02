/**
 * Rule-based voice transcript → food log candidates.
 * Turn number words into digits, split on "and" / commas, pull quantity and
 * portion words, and leave the rest as a food query.
 */

/** Spoken unit → the unit name we store. Longer names first. */
const UNIT_WORDS: Record<string, string> = {
  "cooking spoon": "cooking spoon",
  "serving spoon": "serving spoon",
  tablespoon: "tablespoon",
  tbsp: "tablespoon",
  teaspoon: "teaspoon",
  tsp: "teaspoon",
  handful: "handful",
  serving: "serving",
  portion: "serving",
  helping: "serving",
  derica: "derica",
  packet: "pack",
  bottle: "bottle",
  sachet: "sachet",
  rasher: "rasher",
  fillet: "fillet",
  splash: "splash",
  spoon: "tablespoon",
  glass: "glass",
  glasse: "glass",
  piece: "piece",
  platter: "platter",
  plate: "plate",
  scoop: "scoop",
  slice: "slice",
  stick: "stick",
  wrap: "wrap",
  cube: "cube",
  ball: "ball",
  bowl: "bowl",
  pint: "pint",
  pack: "pack",
  cup: "cup",
  mug: "mug",
  can: "can",
  cob: "cob",
  tin: "can",
  bag: "bag",
  bar: "bar",
};

const UNIT_PATTERN = Object.keys(UNIT_WORDS)
  .map((unit) => unit.replace(/\s+/g, "\\s+"))
  .join("|");

export type VoiceQuantity =
  | { kind: "grams"; grams: number }
  /** `unit` is "each" when only a number was said, as in "two eggs". */
  | { kind: "portion"; count: number; unit: string; size?: "small" | "large" }
  | { kind: "unknown" };

export type VoiceSegment = {
  raw: string;
  foodQuery: string;
  quantity: VoiceQuantity;
};

const ONES: Record<string, number> = Object.fromEntries(
  "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen"
    .split(" ")
    .map((word, i) => [word, i]),
);
const TENS: Record<string, number> = Object.fromEntries(
  "twenty thirty forty fifty sixty seventy eighty ninety".split(" ").map((word, i) => [word, (i + 2) * 10]),
);

/** "a hundred and fifty grams" → "150 grams", "one and a half cups" → "1.5 cups". */
export function digitsFromWords(text: string): string {
  const words = text.replace(/\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)-/g, "$1 ").split(/\s+/);
  const out: string[] = [];
  let i = 0;
  while (i < words.length) {
    const start = i;
    let total = 0;
    let found = false;
    const below100 = (): number | null => {
      const word = words[i] ?? "";
      if (word in TENS) {
        i++;
        const one = ONES[words[i] ?? ""];
        if (one && one < 10) {
          i++;
          return TENS[word]! + one;
        }
        return TENS[word]!;
      }
      if (word in ONES) {
        i++;
        return ONES[word]!;
      }
      return null;
    };
    if ((words[i] === "a" || words[i] === "one") && words[i + 1] === "hundred") {
      i++;
      total = 1;
      found = true;
    } else {
      const n = below100();
      if (n != null) {
        total = n;
        found = true;
      } else if (/^\d+(\.\d+)?$/.test(words[i] ?? "")) {
        total = Number(words[i]);
        found = true;
        i++;
      }
    }
    if (found && words[i] === "hundred") {
      i++;
      total *= 100;
      const back = i;
      if (words[i] === "and") i++;
      const n = below100();
      if (n == null) i = back;
      else total += n;
    }
    if (found) {
      const tail = words.slice(i, i + 3).join(" ");
      if (tail === "and a half") {
        total += 0.5;
        i += 3;
      } else if (tail === "and a quarter") {
        total += 0.25;
        i += 3;
      }
      out.push(String(total));
      continue;
    }
    i = start;
    const two = `${words[i]} ${words[i + 1]}`;
    if (two === "half a" || two === "half an") {
      out.push("0.5");
      i += 2;
    } else if (words[i] === "half") {
      out.push("0.5");
      i++;
    } else {
      out.push(words[i]!);
      i++;
    }
  }
  return out.join(" ");
}

/** Dishes with "and" or "on" in the name, which must not be cut in half. */
const DISHES: [RegExp, string][] = [
  [/\bbig mac\b/g, "bigmac"],
  [/\bbig macs\b/g, "bigmacs"],
  [/\bmac(aroni)? (and|&|n) cheese\b/g, "macaroni cheese"],
  [/\bfish (and|&|n) chips\b/g, "battered cod and chips"],
  [/\b(baked )?beans on toast\b/g, "baked beans and 2 slices of toast"],
  [/ on toast\b/g, " and 2 slices of toast"],
  [/\b(teas?|coffees?) with (a (splash|bit|drop) of )?milk\b/g, "$1 and a splash of milk"],
];

const LEAD_IN =
  /^(?:(?:so|about|around|roughly|um+|uh+|erm*|ok|okay|then|also|today|just|i|i've|i have|we|had|ate|eaten|drank|have|having|for (?:breakfast|lunch|dinner|a snack)|some|like|my|the)\s+)+/;
const TRAIL_OFF = /\s+(?:for (?:breakfast|lunch|dinner|a snack|tea)|today|please|as well|too|this morning|tonight)$/;

function normalize(text: string): string {
  let out = text
    .toLowerCase()
    .replace(/[’`]/g, "'")
    .replace(/(\d),(\d{3})\b/g, "$1$2")
    .replace(/½/g, " and a half ")
    .replace(/\.(?!\d)/g, " ")
    .replace(/[!?"“”]/g, " ")
    .replace(/\ba dozen\b/g, "12")
    .replace(/\ba couple(?: of)?\b/g, "2")
    .replace(/\ba few\b/g, "3")
    .replace(/\s+/g, " ")
    .trim();
  for (const [pattern, dish] of DISHES) out = out.replace(pattern, dish);
  return digitsFromWords(out);
}

/**
 * Phones write speech without commas: "2 eggs a slice of toast". A new amount
 * after a food starts a new item, unless it is that food's weight ("jollof 200 g").
 */
function splitAtAmounts(phrase: string): string[] {
  const words = phrase.split(" ");
  const items: string[][] = [[]];
  words.forEach((word, i) => {
    const current = items[items.length - 1]!;
    const before = words[i - 1] ?? "";
    const startsAmount = /^(\d+(\.\d+)?|\d+(g|ml)|a|an|some)$/.test(word);
    const midAmount = current.length === 0 || /^(of|like|about|\d+(\.\d+)?|a|an|some|small|large|big|medium)$/.test(before);
    const closesWithWeight = new RegExp(`^\\d+(?:\\.\\d+)?\\s*(?:${WEIGHT_PATTERN})$`).test(
      words.slice(i).join(" "),
    );
    if (startsAmount && !midAmount && !closesWithWeight) items.push([word]);
    else current.push(word);
  });
  return items.map((item) => item.join(" "));
}

/** Split transcript into item phrases. */
export function splitVoiceItems(transcript: string): string[] {
  const cleaned = normalize(transcript);
  if (!cleaned) return [];
  return cleaned
    .split(/\s*(?:,|;|\band\b|\bplus\b|\bwith\b|\bthen\b)\s*/i)
    .map((s) => s.trim().replace(LEAD_IN, "").replace(TRAIL_OFF, "").trim())
    .filter(Boolean)
    .flatMap(splitAtAmounts);
}

const WEIGHTS: [RegExp, number][] = [
  [/^(?:kg|kilos?|kilograms?|litres?|liters?|l)$/, 1000],
  [/^(?:oz|ounces?)$/, 28.35],
  [/^(?:lbs?|pounds?)$/, 453.6],
];
const WEIGHT_PATTERN =
  "g|grams?|grammes?|mls?|millilitres?|milliliters?|kg|kilos?|kilograms?|litres?|liters?|l|oz|ounces?|lbs?|pounds?";

function grams(amount: string, unit: string): VoiceQuantity {
  const scale = WEIGHTS.find(([pattern]) => pattern.test(unit))?.[1] ?? 1;
  return { kind: "grams", grams: Math.round(Number(amount) * scale) };
}

const SIZE: Record<string, "small" | "large"> = {
  small: "small",
  little: "small",
  large: "large",
  big: "large",
};

function parseLeadingQuantity(phrase: string): {
  quantity: VoiceQuantity;
  rest: string;
} {
  const rest = phrase.trim();

  // 200g / 200 grams of X / half a litre of X
  const weight = rest.match(
    new RegExp(`^(\\d+(?:\\.\\d+)?)\\s*(${WEIGHT_PATTERN})\\b(?:\\s+of)?\\s*(.*)$`),
  );
  if (weight) {
    return { quantity: grams(weight[1]!, weight[2]!), rest: weight[3]!.trim() };
  }

  // 2 large slices of X / a wrap of X / bowl of X
  const portion = rest.match(
    new RegExp(
      `^(?:(\\d+(?:\\.\\d+)?|a|an)\\s+)?(?:(small|little|large|big|medium)\\s+)?(${UNIT_PATTERN})s?(?:\\s+of)?\\s+(.+)$`,
    ),
  );
  if (portion) {
    const said = portion[1];
    const size = SIZE[portion[2] ?? ""];
    return {
      quantity: {
        kind: "portion",
        count: said && /\d/.test(said) ? Number(said) : 1,
        unit: UNIT_WORDS[portion[3]!.replace(/\s+/g, " ")] ?? portion[3]!,
        ...(size ? { size } : {}),
      },
      rest: portion[4]!.trim(),
    };
  }

  // trailing grams: "jollof 200g"
  const trailing = rest.match(new RegExp(`^(.*?)\\s+(\\d+(?:\\.\\d+)?)\\s*(${WEIGHT_PATTERN})$`));
  if (trailing) {
    return { quantity: grams(trailing[2]!, trailing[3]!), rest: trailing[1]!.trim() };
  }

  // 2 eggs / a large banana / small coffee
  const count = rest.match(
    /^(?:(\d+(?:\.\d+)?|a|an)\s+)?(?:(small|little|large|big|medium)\s+)?(?:of\s+)?(.+)$/,
  );
  if (count && (count[1] || count[2])) {
    // "large fries" is one large serving, not one large chip.
    const size = SIZE[count[2] ?? ""];
    return {
      quantity: {
        kind: "portion",
        count: count[1] && /\d/.test(count[1]) ? Number(count[1]) : 1,
        unit: count[1] ? "each" : "serving",
        ...(size ? { size } : {}),
      },
      rest: count[3]!.trim(),
    };
  }

  return { quantity: { kind: "unknown" }, rest };
}

export function parseVoiceSegment(phrase: string): VoiceSegment {
  const raw = phrase.trim();
  const clean = normalize(raw).replace(LEAD_IN, "").replace(TRAIL_OFF, "").trim();
  const { quantity, rest } = parseLeadingQuantity(clean);
  const foodQuery = rest.replace(/^(?:of|some|the|my)\s+/, "").trim() || clean;
  return { raw, foodQuery, quantity };
}

export function parseVoiceTranscript(transcript: string): VoiceSegment[] {
  return splitVoiceItems(transcript).map(parseVoiceSegment);
}

/**
 * Phones leave out the commas, so "eba egusi soup" arrives as one food. Cuts it
 * where both sides are foods, keeping the longest name on the left. Null when
 * there is no such place.
 */
export async function splitFoods(
  segment: VoiceSegment,
  isFood: (words: string) => Promise<boolean>,
): Promise<VoiceSegment[] | null> {
  const words = segment.foodQuery.split(" ").filter(Boolean);
  for (let cut = words.length - 1; cut > 0; cut--) {
    const left = words.slice(0, cut).join(" ");
    const right = words.slice(cut).join(" ");
    if (!(await isFood(left))) continue;
    const rest: VoiceSegment = { raw: right, foodQuery: right, quantity: { kind: "unknown" } };
    const after = (await isFood(right)) ? [rest] : await splitFoods(rest, isFood);
    if (after) return [{ ...segment, raw: left, foodQuery: left }, ...after];
  }
  return null;
}
