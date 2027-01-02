import { everydayFood, wordKey } from "@/lib/food/everyday-foods";

export type RankableFood = {
  name: string;
  aliases: string[];
  /** Finished dishes come before ingredients that match equally well. */
  is_recipe?: boolean;
  region?: string;
};

type Keys = {
  name: string;
  /** The part before the first comma: "Stew" in "Stew, beef, homemade". */
  head: string;
  /** The first two parts as words: "stew beef". */
  start: string[];
  aliases: string[];
  words: Set<string>;
};

const plain = (text: string) =>
  text
    .toLowerCase()
    // iPhones type a curly one.
    .replace(/[’‘]/g, "'")
    .replace(/[-&/]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const keyCache = new WeakMap<RankableFood, Keys>();

function keysOf(food: RankableFood): Keys {
  const cached = keyCache.get(food);
  if (cached) return cached;
  const name = plain(food.name);
  const aliases = food.aliases.map(plain);
  const keys = {
    name,
    head: ` ${name.split(/[,(:]/)[0]!.trim()} `,
    start: wordKey(name.split(/[,(:]/).slice(0, 2).join(" ")).split(" "),
    aliases,
    words: new Set(wordKey([name, ...aliases].join(" ")).split(" ")),
  };
  keyCache.set(food, keys);
  return keys;
}

/** Lower is better, 99 is no match. `usual` is what people normally mean by the query. */
function scoreFood(
  food: RankableFood,
  query: string,
  queryWords: string[],
  usual: string | undefined,
): number {
  const { name, head, start, aliases, words } = keysOf(food);
  if (aliases.includes(query)) return 0;
  if (name === query) return 1;
  if (food.name === usual) return 1;
  if (aliases.some((alias) => alias.startsWith(`${query} `))) return 2;
  if (name.startsWith(query) || aliases.some((alias) => alias.startsWith(query))) return 3;
  if (head.includes(` ${query} `)) return 4;
  // "chicken curry" is "Curry, chicken, homemade".
  if (start.length === queryWords.length && start.every((word) => queryWords.includes(word))) return 5;
  if (aliases.some((alias) => alias.includes(query))) return 6;
  if (name.includes(query)) return 7;
  // "boiled eggs" should find "Eggs, chicken, whole, boiled".
  if (queryWords.every((word) => words.has(word))) return 8;
  return 99;
}

/** Letters to change to turn one word into the other, giving up past `max`. */
function typos(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(
        row[j]! + 1,
        next[j - 1]! + 1,
        row[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
    if (Math.min(...next) > max) return max + 1;
    row = next;
  }
  return row[b.length]!;
}

/** Names spelled almost like the query: "ogbonno" finds "Ogbono soup". */
function misspelled<T extends RankableFood>(foods: T[], query: string): T[] {
  if (query.length < 5) return [];
  const max = query.length < 8 ? 1 : 2;
  return foods
    .map((food) => {
      const { name, aliases } = keysOf(food);
      return {
        food,
        gap: Math.min(...[name, ...aliases].map((text) => typos(query, text, max))),
      };
    })
    .filter((row) => row.gap <= max)
    .sort((a, b) => a.gap - b.gap || compare(a.food, b.food))
    .map((row) => row.food);
}

/** Foods from where they live come first, and among those the plainest name. */
function homeFirst(a: RankableFood, b: RankableFood, home: string[]): number {
  if (home.length === 0) return 0;
  const place = (food: RankableFood) => (home.indexOf(food.region ?? "") + 1 || home.length + 1);
  const gap = place(a) - place(b);
  // Nigerian and British foods share one list with names made for it, so there
  // a finished dish still beats an ingredient from home.
  if (!hasOwnList(home)) return compareDish(a, b) || gap;
  return gap || (place(a) <= home.length ? a.name.length - b.name.length : 0);
}

const hasOwnList = (home: string[]) => home.some((region) => region !== "NG" && region !== "UK");

const compareDish = (a: RankableFood, b: RankableFood) =>
  Number(b.is_recipe ?? false) - Number(a.is_recipe ?? false);

function compare(a: RankableFood, b: RankableFood): number {
  return compareDish(a, b) || a.name.localeCompare(b.name);
}

/** True when a name or alias starts with what they typed, so it is probably the food they mean. */
export function isCloseMatch(food: RankableFood, query: string): boolean {
  const q = plain(query);
  return q !== "" && scoreFood(food, q, wordKey(q).split(" "), everydayFood(q)?.food) <= 5;
}

/**
 * Rank foods so alias hits like “iyan” beat long lab names. `home` is the
 * regions to put first when foods fit equally well.
 */
export function rankLocalFoods<T extends RankableFood>(
  foods: T[],
  query: string,
  home: string[] = [],
): T[] {
  const q = plain(query);
  if (!q) {
    return [...foods].sort((a, b) => a.name.localeCompare(b.name));
  }
  const words = wordKey(q).split(" ");
  // These are British names, so they only help where British foods come first.
  const usual = !hasOwnList(home) ? everydayFood(q)?.food : undefined;
  const hits = foods
    .map((food) => ({ food, score: scoreFood(food, q, words, usual) }))
    .filter((row) => row.score < 99)
    .sort((a, b) => a.score - b.score || homeFirst(a.food, b.food, home) || compare(a.food, b.food))
    .map((row) => row.food);
  return hits.length > 0 ? hits : misspelled(foods, q);
}
