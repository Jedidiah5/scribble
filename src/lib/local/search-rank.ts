import { wordKey } from "@/lib/food/everyday-foods";

export type RankableFood = {
  name: string;
  aliases: string[];
};

function scoreFood(food: RankableFood, query: string): number {
  const name = food.name.toLowerCase();
  const aliases = food.aliases.map((alias) => alias.toLowerCase());
  if (aliases.some((alias) => alias === query)) return 0;
  if (name === query) return 1;
  if (aliases.some((alias) => alias.startsWith(query))) return 2;
  if (name.startsWith(query)) return 3;
  if (aliases.some((alias) => alias.includes(query))) return 4;
  if (name.includes(query)) return 5;
  // "boiled eggs" should find "Eggs, chicken, whole, boiled".
  const have = new Set(wordKey([name, ...aliases].join(" ")).split(" "));
  if (wordKey(query).split(" ").every((word) => have.has(word))) return 6;
  return 99;
}

/** Rank local foods so alias hits like “iyan” beat long lab names. */
export function rankLocalFoods<T extends RankableFood>(
  foods: T[],
  query: string,
): T[] {
  const q = query.trim().toLowerCase();
  if (!q) {
    return [...foods].sort((a, b) => a.name.localeCompare(b.name));
  }
  return foods
    .map((food) => ({ food, score: scoreFood(food, q) }))
    .filter((row) => row.score < 99)
    .sort((a, b) => a.score - b.score || a.food.name.localeCompare(b.food.name))
    .map((row) => row.food);
}
