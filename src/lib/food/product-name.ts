const PRICE = /(?:\b(?:and|for|only|now|just|rrp|pmp?)\b[\s:.-]*)*(?:[£€$₦]\s?\d+(?:[.,]\d{1,2})?|\b\d+(?:\.\d{1,2})?\s?(?:gbp|naira)\b)(?:\s*\b(?:pmp?|rrp|each)\b)*/gi;

/** Anyone can type a product's name on Open Food Facts, so prices and shouting get in. */
export function cleanProductName(name: string): string {
  const clean = name
    .replace(PRICE, " ")
    .replace(/\bPMP\b/g, " ")
    .replace(/\(\s*\)|\[\s*\]/g, " ")
    .replace(/\b[A-Z]{4,}\b/g, (word) => word[0] + word.slice(1).toLowerCase())
    .replace(/\s+([,.])/g, "$1")
    .replace(/\s+/g, " ")
    .replace(/^[\s,.\-–|]+|[\s,\-–|]+$/g, "");
  return clean || name.trim();
}

/** Tidies names saved before this, and leaves every other food alone. */
export const foodName = (food: { name: string; source: string }): string =>
  food.source === "off" ? cleanProductName(food.name) : food.name;
