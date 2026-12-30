/**
 * What people mean by the short names they say out loud, and how much one
 * usually weighs. The food tables only have long lab names ("Eggs, chicken,
 * whole, boiled") and few portion sizes. Weights are typical UK sizes, so
 * anything that comes from here is shown to the user as an estimate.
 */

export type EverydayFood = {
  /** The exact name of the food in the catalogue. */
  food: string;
  /** Grams used when no amount was said. */
  serving: number;
  /** Grams for each spoken unit. `each` is one whole one. */
  units: Record<string, number>;
};

type Row = [spoken: string, food: string, serving: number, units?: Record<string, number>];

const EGG = { each: 50 };
const SLICE = { slice: 36, each: 36, piece: 36 };
const FRUIT = (each: number) => ({ each, piece: each, cup: 150, handful: 80, bowl: 150 });
const VEG = { cup: 90, handful: 40, serving: 80, tablespoon: 25, bowl: 160 };
const GRAIN = { cup: 160, bowl: 250, plate: 250, serving: 180, tablespoon: 25 };
const DRINK = { each: 200, cup: 200, glass: 200, mug: 250, can: 330, bottle: 500, pint: 568, splash: 30, tablespoon: 15, serving: 200 };
const SPREAD = { each: 15, tablespoon: 15, teaspoon: 5, serving: 15, scoop: 15 };

const ROWS: Row[] = [
  // Eggs and breakfast
  ["egg|boiled egg|hard boiled egg|soft boiled egg", "Eggs, chicken, whole, boiled", 100, EGG],
  ["fried egg", "Eggs, chicken, whole, fried in sunflower oil", 100, { each: 60 }],
  ["poached egg", "Eggs, chicken, whole, poached", 100, EGG],
  ["scrambled egg", "Eggs, chicken, whole, scrambled, without milk", 120, { each: 60, cup: 200 }],
  ["omelette|omelet", "Omelette, plain, homemade", 120, { each: 120 }],
  ["bread|white bread", "Bread, white, average", 72, SLICE],
  ["brown bread", "Bread, brown, average", 72, SLICE],
  ["wholemeal bread|whole wheat bread|wholewheat bread", "Bread, wholemeal, average", 72, SLICE],
  ["toast|white toast", "Bread, white, toasted", 62, { slice: 31, each: 31, piece: 31 }],
  ["brown toast", "Bread, brown, toasted", 62, { slice: 31, each: 31, piece: 31 }],
  ["wholemeal toast", "Bread, wholemeal, toasted", 62, { slice: 31, each: 31, piece: 31 }],
  ["bagel", "Bagels, plain", 90, { each: 90 }],
  ["croissant", "Croissants", 60, { each: 60 }],
  ["crumpet", "Crumpets, toasted", 80, { each: 40 }],
  ["naan|naan bread", "Bread, naan, retail", 160, { each: 160 }],
  ["pitta|pitta bread|pita|pita bread", "Bread, pitta, white", 60, { each: 60 }],
  ["tortilla|tortilla wrap|wrap", "Tortilla, wheat, soft", 60, { each: 60 }],
  ["porridge|oatmeal", "Porridge, made with whole milk", 250, { each: 250, bowl: 250, cup: 240, serving: 250 }],
  ["oat|porridge oat|rolled oat", "Oats, rolled, raw", 40, { cup: 90, bowl: 50, handful: 25, tablespoon: 10, scoop: 40, serving: 40 }],
  ["weetabix", "Breakfast cereal, wheat biscuits, Weetabix type, fortified", 40, { each: 20, piece: 20, bowl: 40 }],
  ["cornflake|corn flake", "Cornflakes (breakfast cereal), unfortified", 30, { bowl: 30, cup: 30, handful: 15, serving: 30 }],
  ["muesli", "Muesli, Swiss style, unfortified", 50, { bowl: 50, cup: 85, handful: 30, serving: 50 }],
  ["pancake", "Pancakes, sweet, made with semi skimmed milk, homemade", 110, { each: 55, piece: 55 }],

  // Fruit
  ["banana", "Bananas, flesh only", 100, FRUIT(100)],
  ["apple", "Apples, eating, raw, flesh and skin", 130, FRUIT(130)],
  ["orange", "Oranges, flesh only", 140, FRUIT(140)],
  ["pear", "Pears, raw, flesh and skin", 150, FRUIT(150)],
  ["peach", "Peaches, raw, flesh and skin", 110, FRUIT(110)],
  ["avocado", "Avocado, fruit, raw", 140, { each: 140, slice: 20, cup: 150 }],
  ["mango", "Mangoes, ripe, flesh only, raw", 150, { ...FRUIT(200), slice: 40 }],
  ["pineapple", "Pineapple, flesh only, raw", 80, { slice: 40, cup: 160, handful: 80, bowl: 160, serving: 80 }],
  ["watermelon", "Watermelon, fruit, raw", 200, { slice: 200, cup: 150, bowl: 200, serving: 200 }],
  ["grape", "Grapes, average", 80, { each: 5, handful: 80, cup: 150, bowl: 150, serving: 80 }],
  ["strawberry", "Strawberries, raw", 80, { each: 12, handful: 80, cup: 150, bowl: 150, serving: 80 }],
  ["blueberry", "Blueberries", 80, { each: 1, handful: 80, cup: 150, bowl: 150, serving: 80 }],

  // Dairy, spreads and extras
  ["milk|semi skimmed milk", "Milk, semi-skimmed, pasteurised, average", 200, DRINK],
  ["whole milk|full fat milk", "Milk, whole, pasteurised, average", 200, DRINK],
  ["skimmed milk", "Milk, skimmed, pasteurised, average", 200, DRINK],
  ["yogurt|yoghurt", "Yogurt, whole milk, plain", 150, { each: 125, cup: 240, bowl: 200, tablespoon: 40, scoop: 60, serving: 150 }],
  ["greek yogurt|greek yoghurt", "Yogurt, Greek style, plain", 150, { each: 150, cup: 240, bowl: 200, tablespoon: 40, scoop: 60, serving: 150 }],
  ["cheese|cheddar|cheddar cheese", "Cheese, Cheddar, English", 30, { slice: 25, piece: 30, handful: 30, cup: 110, tablespoon: 10, serving: 30 }],
  ["mozzarella", "Cheese, Mozzarella, fresh", 60, { each: 125, ball: 125, slice: 30, handful: 30, serving: 60 }],
  ["butter", "Butter, salted", 10, { ...SPREAD, tablespoon: 14, serving: 10 }],
  ["peanut butter", "Peanut butter, smooth", 20, { ...SPREAD, tablespoon: 20, teaspoon: 8, serving: 20 }],
  ["honey", "Honey", 20, { ...SPREAD, tablespoon: 20, teaspoon: 7 }],
  ["jam|marmalade", "Jam or marmalade", 15, SPREAD],
  ["sugar", "Sugar, white", 5, { each: 5, teaspoon: 5, tablespoon: 13, cup: 200, serving: 5 }],
  ["olive oil", "Olive oil", 11, { tablespoon: 11, teaspoon: 4, splash: 5, serving: 11 }],
  ["mayo|mayonnaise", "Mayonnaise, standard, retail", 15, SPREAD],
  ["ketchup|tomato ketchup|tomato sauce", "Tomato ketchup", 15, SPREAD],
  ["hummus|houmous", "Houmous", 30, { ...SPREAD, tablespoon: 30, serving: 30 }],

  // Meat and fish
  ["chicken|chicken breast|grilled chicken|grilled chicken breast", "Chicken, breast, grilled without skin, meat only", 130, { each: 130, piece: 130, cup: 140, slice: 20, handful: 60, serving: 130 }],
  ["chicken thigh", "Chicken, thighs, casseroled, meat and skin", 90, { each: 45, piece: 45 }],
  ["chicken wing", "Chicken wings, marinated, meat and skin, barbecued", 105, { each: 35, piece: 35 }],
  ["chicken drumstick|drumstick|chicken leg", "Chicken, drumsticks, roasted, meat and skin", 90, { each: 50, piece: 50 }],
  ["turkey", "Turkey slices", 60, { slice: 20, piece: 40, serving: 60 }],
  ["steak|beef steak", "Beef, sirloin steak, grilled rare, lean", 170, { each: 170, piece: 170, slice: 30 }],
  ["burger|hamburger|beef burger|beefburger", "Burger, hamburger, takeaway", 110, { each: 110 }],
  ["cheeseburger|cheese burger", "Burger, cheeseburger, takeaway", 120, { each: 120 }],
  ["sausage", "Sausages, pork, chilled, grilled", 80, { each: 40, piece: 40 }],
  ["bacon|bacon rasher|rasher", "Bacon rashers, back, grilled", 50, { each: 25, rasher: 25, slice: 25, piece: 25 }],
  ["ham", "Ham", 40, { slice: 20, piece: 20, serving: 40 }],
  ["salmon|salmon fillet", "Salmon, wild, grilled", 120, { each: 120, fillet: 120, piece: 120, serving: 120 }],
  ["tuna|tinned tuna|canned tuna", "Tuna, canned in water, drained", 100, { can: 100, each: 100, cup: 150, tablespoon: 25, serving: 100 }],
  ["cod|cod fillet|white fish", "Cod, flesh only, baked", 120, { each: 120, fillet: 120, piece: 120, serving: 120 }],
  ["battered cod|battered fish|fried fish", "Cod, in batter, baked", 180, { each: 180, fillet: 180, piece: 180 }],
  ["prawn", "Prawns, king, purchased cooked", 80, { each: 10, handful: 60, cup: 140, serving: 80 }],
  ["fish finger", "Fish fingers, cod, grilled/baked", 84, { each: 28, piece: 28 }],

  // Carbs, beans and vegetables
  ["pasta|white pasta|penne|fusilli", "Pasta, white, dried, boiled in unsalted water", 180, GRAIN],
  ["spaghetti", "Pasta, white, spaghetti, dried, boiled in unsalted water", 180, GRAIN],
  ["noodle|egg noodle", "Noodles, egg, medium, dried, boiled in unsalted water", 180, GRAIN],
  ["couscous", "Couscous, plain, cooked", 160, GRAIN],
  ["potato|boiled potato", "Potatoes, new and salad, boiled in unsalted water, flesh and skin", 175, { each: 90, cup: 150, serving: 175 }],
  ["mash|mashed potato", "Potatoes, old, mashed with butter", 200, { cup: 210, scoop: 60, serving: 200, bowl: 250, tablespoon: 45 }],
  ["jacket potato|baked potato", "Potatoes, old, baked, flesh and skin", 200, { each: 200 }],
  ["sweet potato", "Sweet potato, baked", 150, { each: 150, cup: 200, serving: 150 }],
  ["chip|fry|french fry", "Potato chips, oven ready, no batter, baked", 150, { each: 8, handful: 60, bowl: 165, cup: 100, plate: 200, serving: 150 }],
  ["baked bean", "Baked beans, canned in tomato sauce", 200, { can: 400, cup: 250, tablespoon: 40, bowl: 250, serving: 200 }],
  ["lentil", "Lentils, green and brown, whole, dried, boiled in unsalted water", 150, GRAIN],
  ["broccoli", "Broccoli, green, boiled in unsalted water", 80, VEG],
  ["carrot", "Carrots, old, boiled in unsalted water", 80, { ...VEG, each: 60 }],
  ["pea|garden pea", "Peas, frozen, microwaved", 80, { ...VEG, cup: 145 }],
  ["sweetcorn", "Sweetcorn kernels, canned in water, drained", 80, { ...VEG, can: 160, cup: 160 }],
  ["spinach", "Spinach, mature, boiled in unsalted water", 80, { ...VEG, cup: 180 }],
  ["tomato", "Tomatoes, standard, raw", 85, { each: 85, slice: 17, cup: 180, handful: 80 }],
  ["cucumber", "Cucumber, raw, flesh and skin", 60, { each: 300, slice: 6, cup: 120, handful: 60 }],
  ["lettuce", "Lettuce, average, raw", 40, { cup: 40, handful: 30, bowl: 80, each: 160 }],
  ["salad|green salad|side salad", "Salad, green", 95, { each: 95, bowl: 150, cup: 50, plate: 150, serving: 95 }],

  // Meals
  ["pizza|margherita|cheese pizza", "Pizza, cheese and tomato, retail", 200, { slice: 70, piece: 70, each: 400 }],
  ["macaroni cheese|mac n cheese", "Macaroni cheese, homemade", 300, { bowl: 300, cup: 230, plate: 350, serving: 300, each: 300 }],
  ["lasagne|lasagna", "Lasagne, homemade", 350, { slice: 300, piece: 300, plate: 350, serving: 350, each: 350 }],
  ["spaghetti bolognese|spag bol|bolognese", "Spaghetti bolognese, homemade", 400, { bowl: 400, plate: 400, cup: 250, serving: 400, each: 400 }],
  ["chicken sandwich", "Sandwich, white bread, chicken salad", 180, { each: 180 }],
  ["ham sandwich", "Sandwich, white bread, ham salad", 180, { each: 180 }],
  ["tuna sandwich", "Sandwich, white bread, tuna mayonnaise", 180, { each: 180 }],
  ["egg sandwich", "Sandwich, white bread, egg mayonnaise", 180, { each: 180 }],
  ["cheese sandwich", "Sandwich, white bread, cheddar cheese and pickle", 180, { each: 180 }],
  ["bigmac|mac", "Burger, Big Mac, takeaway", 215, { each: 215 }],
  ["chicken burger", "Burger, chicken, takeaway", 180, { each: 180 }],
  ["chicken nugget|nugget", "Chicken pieces, coated, takeaway", 100, { each: 17, piece: 17, serving: 100 }],
  ["fried chicken", "Chicken pieces, coated, takeaway", 160, { each: 80, piece: 80, serving: 160 }],
  ["kebab|doner|doner kebab", "Doner kebab in pitta bread with salad", 330, { each: 330 }],
  ["curry|chicken curry", "Curry, chicken, average, takeaway", 300, { bowl: 300, cup: 240, plate: 350, serving: 300, each: 300 }],
  ["egg fried rice", "Rice, egg fried, takeaway", 250, GRAIN],
  ["indomie|instant noodle", "Instant noodles (Indomie), made from wheat flour, previously fried and dried, without flavouring, boiled and drained*", 200, { pack: 200, bowl: 250, serving: 200, each: 200 }],
  ["bean|brown bean|black eyed bean|black eyed pea", "Cowpea, not soaked, boiled* (without salt), drained", 160, GRAIN],
  ["plantain|fried plantain|dodo", "Plantain, deep fried in unfortified vegetable oil*", 120, { each: 120, slice: 15, piece: 40, plate: 200, serving: 120 }],
  ["roast potato", "Potatoes, old, roasted in rapeseed oil", 200, { each: 50, piece: 50, serving: 200 }],
  ["gravy", "Gravy instant granules, made up with water", 50, { tablespoon: 15, cup: 240, splash: 30, serving: 50 }],
  ["sausage roll", "Sausage roll, flaky pastry, ready-to-eat, retail", 60, { each: 60, piece: 60 }],
  ["samosa", "Meat samosas, takeaway", 70, { each: 70, piece: 70 }],
  ["spring roll", "Spring rolls, meat, takeaway", 60, { each: 60, piece: 60 }],
  ["tuna mayo sandwich|tuna mayonnaise sandwich", "Sandwich, white bread, tuna mayonnaise", 180, { each: 180 }],
  ["blt", "Sandwich, white bread, bacon, lettuce and tomato", 200, { each: 200 }],

  // Snacks and drinks
  ["chocolate|milk chocolate|chocolate bar", "Chocolate, milk", 45, { each: 45, bar: 45, piece: 7, slice: 7, serving: 30 }],
  ["crisp", "Potato crisps, fried in sunflower oil", 30, { pack: 30, bag: 30, each: 2, handful: 15, bowl: 40, serving: 30 }],
  ["biscuit|digestive|digestive biscuit", "Biscuits, digestive, plain", 30, { each: 15, piece: 15 }],
  ["ice cream", "Ice cream, dairy, vanilla, soft scoop", 100, { scoop: 60, bowl: 150, cup: 130, each: 60, serving: 100 }],
  ["doughnut|donut", "Doughnuts, with jam", 75, { each: 75 }],
  ["flapjack", "Flapjacks, retail", 60, { each: 60, piece: 60, bar: 60 }],
  ["popcorn", "Popcorn, salted, retail", 25, { bowl: 30, cup: 8, handful: 6, pack: 25, bag: 25, serving: 25 }],
  ["nut|mixed nut", "Nuts, mixed", 30, { handful: 30, cup: 140, serving: 30 }],
  ["almond", "Almonds, whole kernels", 30, { each: 1.2, handful: 30, cup: 140, serving: 30 }],
  ["cashew|cashew nut", "Cashew nuts, kernel only, roasted and salted", 30, { each: 1.5, handful: 30, cup: 140, serving: 30 }],
  ["peanut", "Peanuts, roasted and salted", 30, { each: 0.8, handful: 30, cup: 145, pack: 50, serving: 30 }],
  ["coke|cola|coca cola|pepsi", "Cola", 330, { ...DRINK, each: 330 }],
  ["diet coke|coke zero|diet cola|pepsi max", "Cola, diet", 330, { ...DRINK, each: 330 }],
  ["smoothie|fruit smoothie", "Smoothies", 250, { ...DRINK, each: 250, serving: 250 }],
  ["milkshake|milk shake", "Milkshake, thick, takeaway", 300, { ...DRINK, each: 300 }],
  ["muffin|blueberry muffin", "Muffins, American, not chocolate, retail", 85, { each: 85 }],
  ["brownie", "Brownies, chocolate, homemade", 50, { each: 50, piece: 50, slice: 50 }],
  ["scone", "Scones, plain, retail", 60, { each: 60 }],
  ["raisin", "Raisins, dried", 30, { handful: 30, cup: 150, tablespoon: 15, serving: 30 }],
  ["orange juice", "Orange juice, chilled", 200, DRINK],
  ["tea|cup of tea", "Tea, infusion", 250, { ...DRINK, each: 250, cup: 250 }],
  ["coffee|black coffee|americano", "Coffee, liquid", 250, { ...DRINK, each: 250, cup: 250 }],
  ["latte|cappuccino|flat white", "Coffee, cappuccino, latte", 300, { ...DRINK, each: 300, cup: 300 }],
  ["beer|lager", "Lager, standard", 568, { ...DRINK, each: 568 }],
  ["wine|red wine", "Wine, red", 175, { ...DRINK, each: 175, glass: 175, bottle: 750 }],
  ["white wine", "Wine, white, dry", 175, { ...DRINK, each: 175, glass: 175, bottle: 750 }],
];

/** "eggs" → "egg", "strawberries" → "strawberry", "tomatoes" → "tomato". */
export function singular(word: string): string {
  if (word.length <= 3 || /(ss|us|is)$/.test(word)) return word;
  if (word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (/(oes|ches|shes|sses|xes)$/.test(word)) return word.slice(0, -2);
  return word.endsWith("s") ? word.slice(0, -1) : word;
}

export function wordKey(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9%\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map(singular)
    .join(" ");
}

const BY_NAME = new Map<string, EverydayFood>(
  ROWS.flatMap(([spoken, food, serving, units = {}]) =>
    spoken.split("|").map((name) => [wordKey(name), { food, serving, units }] as const),
  ),
);

/** Words that do not change which food is meant. */
const PLAIN_WORDS = new Set(
  "fresh ripe plain cooked hot cold sliced chopped homemade tasty nice organic whole my the some of".split(" "),
);

export function everydayFood(spoken: string): EverydayFood | null {
  const key = wordKey(spoken);
  const exact = BY_NAME.get(key);
  if (exact) return exact;
  const trimmed = key
    .split(" ")
    .filter((word) => !PLAIN_WORDS.has(word))
    .join(" ");
  return BY_NAME.get(trimmed) ?? null;
}

export function everydayFoodNames(): string[] {
  return [...new Set(ROWS.map((row) => row[1]))];
}

/** Rough weights for a unit when nothing better is known about the food. */
export const ROUGH_UNITS: Record<string, number> = {
  each: 100,
  serving: 200,
  bowl: 250,
  plate: 350,
  cup: 160,
  glass: 200,
  mug: 250,
  can: 330,
  bottle: 500,
  pint: 568,
  pack: 100,
  bag: 100,
  bar: 45,
  slice: 40,
  piece: 80,
  fillet: 120,
  rasher: 25,
  handful: 30,
  scoop: 30,
  ball: 120,
  wrap: 200,
  derica: 300,
  splash: 30,
  tablespoon: 15,
  teaspoon: 5,
  "cooking spoon": 30,
  "serving spoon": 50,
};
