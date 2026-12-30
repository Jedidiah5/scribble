/**
 * More Nigerian dishes, by the names people actually type. Every number comes
 * from WAFCT 2019 or CoFID 2021 ingredients × grams ÷ cooked yield; batches and
 * yields are home-kitchen sizes. Checked against published figures:
 *
 * - Sanusi & Olurin 2012 (413 adults in Ibadan): mean portion sizes and energy
 *   for swallows, soups, stews, beans, pap. ajol.info/index.php/ajbr/article/view/108934
 * - Uzokwe et al. 2024, myfood24 West Africa. doi.org/10.3390/nu16203497
 * - Omah et al. 2015: egusi and bitterleaf soup with meat. ajol.info/index.php/as/article/view/118527
 * - Lawal et al. 2009: okro and ogbono soup recipes. core.ac.uk/download/478334633.pdf
 * - Ebira and Igala dishes: amiablelara.blogspot.com/2023/04 and legit.ng/1118963
 *
 * Drinks that are strained (kunu, zobo, tiger nut milk) count only what stays
 * in the drink. Fried foods count the oil they take up, not the oil in the pan.
 */

import type { PortionSpec } from "./food-portions";
import type { RecipeSpec } from "./nigerian-recipes";

/** Short names for the ingredient rows. `12-345` codes are CoFID, `12_345` are WAFCT. */
const ING = {
  // Pepper mix and seasoning
  tomato: "04_021", tatashe: "04_047", greenPepper: "04_049", rodo: "04_046", onion: "04_018",
  paste: "04_066", ginger: "04_082", garlic: "04_015", crayfish: "09_057", iru: "03_042",
  curry: "13_022", chilliPowder: "13_006", sugar: "13_002", honey: "13_001", yeast: "13_017",
  // Oils and spreads
  palmOil: "11_004", oil: "11_010", margarine: "11_029", mayo: "17-654", ketchup: "17-709",
  // Leaves and vegetables
  spinach: "04_057", ugu: "04_053", waterleaf: "04_078", leaves: "04_131", bitterleaf: "04_022",
  ewedu: "04_038", okra: "04_017", dryOkra: "04_077", kuka: "04_002", sorrel: "04_016",
  gardenEgg: "04_074", cabbage: "04_005", carrot: "04_006", greenBeans: "04_003", pumpkin: "04_051",
  cucumber: "04_032", potato: "02_009",
  // Seeds and nuts
  egusi: "06_013", ogbono: "06_008", groundnut: "06_010", groundnutPaste: "06_026",
  groundnutCake: "06_028", sesame: "06_039", palmFruit: "05_040", coconut: "06_002",
  coconutMilk: "06_006", tigerNut: "02_026",
  // Staples
  rice: "01_037", boiledRice: "01_038", ofada: "01_067", riceFlour: "01_079", yam: "02_034",
  waterYam: "02_017", yamFlour: "02_036", plantainFlour: "02_048", cocoyam: "02_005",
  garri: "02_039", fufuFlour: "02_040", lafun: "02_038", cassava: "02_001", cassavaFlour: "02_004",
  ripePlantain: "02_044", greenPlantain: "02_046", sweetPotato: "02_022", semolina: "11-903",
  wholemeal: "11-889", flour: "01_089", oats: "01_101", cornFlour: "01_058", corn: "01_005",
  dryCorn: "01_004", millet: "01_063", custardPowder: "11-1138", cornStarch: "11-1045",
  spaghetti: "11-722", noodles: "01_077", bread: "01_045", pitta: "11-974",
  // Beans
  beans: "03_004", peeledBeans: "03_045", bambara: "03_001", pigeonPea: "03_032", soya: "03_008",
  // Meat, fish, eggs, milk
  beef: "18-077", goat: "07_046", chicken: "18-297", turkey: "18-352", shaki: "07_021",
  liver: "07_001", kidney: "07_019", gizzard: "18-393", snail: "07_083", cornedBeef: "07_025",
  mince: "18-469", titus: "16-393", catfish: "09_060", hake: "16-070", tilapia: "09_041",
  dryFish: "09_053", stockfish: "16-158", sardines: "16-439", prawns: "09_059", crab: "09_055",
  egg: "08_001", milkPowder: "10_002", tinMilk: "10_016", milk: "10_001", nono: "10_022",
  cocoaDrink: "13_028",
} as const;

type Ing = keyof typeof ING;
const OILS = new Set<string>(["palmOil", "oil"]);

const p = (spec: Record<string, number>): PortionSpec[] =>
  Object.entries(spec).map(([unitName, grams]) => ({ unitName, grams }));

const SOUP = p({ "serving spoon": 50, serving: 200, bowl: 300 });
const STEW = p({ "serving spoon": 60, serving: 200, bowl: 300 });
const SAUCE = p({ "serving spoon": 40, serving: 100 });
const PEPPER_SOUP = p({ serving: 350, bowl: 350 });
const SWALLOW = p({ wrap: 250, ball: 120, serving: 350 });
const RICE = p({ "serving spoon": 50, cup: 160, serving: 250, plate: 350 });
const POTTAGE = p({ "serving spoon": 60, serving: 300, plate: 350, bowl: 350 });
const DRINK = p({ cup: 250, glass: 250, bottle: 500 });
const PAP = p({ cup: 250, serving: 400, bowl: 500 });
const MEAT = (piece: number) => p({ piece, serving: 100 });
const EACH = (piece: number, serving = piece) => p({ piece, serving });

type Row = [
  key: string,
  name: string,
  aliases: string,
  yieldG: number,
  ingredients: Partial<Record<Ing, number>>,
  portions: PortionSpec[],
  /** Built from another dish in this list, or one of the first recipes. */
  from?: Record<string, number>,
];

/** Dishes whose main ingredient has no lab row, so a close one stands in. */
const ESTIMATES = new Set(["nkwobi", "zobo", "chapman", "dambu-nama", "tigernut-milk"]);

const ROWS: Row[] = [
  // ------------------------------------------------------------------ stews
  ["fish-stew", "Fish stew", "nigerian fish stew|stew with fish|obe eja|titus stew|mackerel stew|eja dindin stew", 1120, { titus: 500 }, STEW, { stew: 700 }],
  ["sardine-stew", "Sardine stew", "stew with sardine|sardine sauce|geisha stew|tin fish stew|tinned fish stew", 570, { sardines: 180 }, STEW, { stew: 400 }],
  ["chicken-stew", "Chicken stew", "nigerian chicken stew|stew with chicken|obe adie|obe adiye", 1150, { chicken: 600 }, STEW, { stew: 700 }],
  ["beef-stew", "Nigerian beef stew", "stew with beef|stew and meat|meat stew|obe eran", 1130, { beef: 600 }, STEW, { stew: 700 }],
  ["goat-stew", "Goat meat stew", "goat stew|stew with goat meat|obe eran ewure", 1130, { goat: 600 }, STEW, { stew: 700 }],
  ["turkey-stew", "Turkey stew", "stew with turkey|nigerian turkey stew", 1150, { turkey: 600 }, STEW, { stew: 700 }],
  ["assorted-stew", "Assorted meat stew", "stew with assorted|assorted stew|orisirisi", 1120, { beef: 200, shaki: 250, liver: 100 }, STEW, { stew: 700 }],
  ["egg-stew", "Egg stew", "egg sauce|nigerian egg sauce|egg and tomato sauce|stewed eggs|obe eyin", 430, { egg: 250, tomato: 120, tatashe: 40, onion: 60, rodo: 10, oil: 25 }, p({ "serving spoon": 50, serving: 150 })],
  ["corned-beef-stew", "Corned beef sauce", "corned beef stew|stew with corned beef", 700, { cornedBeef: 340 }, SAUCE, { stew: 400 }],
  ["ayamase", "Ayamase", "ofada stew|ofada sauce|designer stew|green pepper stew|aya mase", 750, { greenPepper: 400, rodo: 60, onion: 150, palmOil: 120, iru: 25, crayfish: 15, beef: 150, shaki: 150, egg: 100 }, SAUCE],
  ["buka-stew", "Buka stew", "obe ata dindin|mama put stew|party stew|bukka stew", 900, { tatashe: 350, tomato: 200, rodo: 40, onion: 200, palmOil: 100, iru: 10, beef: 300, shaki: 150 }, STEW],
  ["ata-dindin", "Ata dindin", "fried pepper sauce|pepper sauce|ata din din|fried pepper|agoyin pepper|pepper stew", 450, { tatashe: 350, rodo: 60, onion: 150, oil: 70 }, SAUCE],
  ["garden-egg-stew", "Garden egg stew", "garden egg sauce|obe igba|eggplant stew nigerian", 650, { gardenEgg: 400, tomato: 100, rodo: 20, onion: 80, palmOil: 45, dryFish: 40, crayfish: 15 }, SAUCE],
  ["gizdodo", "Gizdodo", "gizzard and dodo|gizzard and plantain|giz dodo", 700, { gizzard: 350, tatashe: 120, onion: 80, rodo: 15, oil: 25 }, p({ serving: 200, cup: 150, plate: 300 }), { dodo: 300 }],
  ["vegetable-sauce", "Vegetable sauce", "ugu sauce|green sauce", 480, { ugu: 300, tomato: 80, onion: 80, rodo: 20, crayfish: 10, oil: 35 }, SAUCE],
  ["curry-sauce", "Nigerian curry sauce with chicken", "curry sauce nigerian|nigerian curry|nigerian chicken curry", 1000, { chicken: 500, potato: 200, carrot: 100, onion: 100, greenPepper: 50, oil: 25, curry: 15, cornStarch: 15 }, STEW],

  // ------------------------------------------------------------------ soups
  ["egusi-meat", "Egusi soup with meat", "egusi and meat|egusi with assorted|egusi soup and beef|egusi with fish", 1250, { beef: 300, dryFish: 50, stockfish: 40 }, SOUP, { egusi: 900 }],
  ["egusi-ijebu", "Egusi ijebu", "ijebu egusi|egusi without vegetable|obe egusi", 850, { egusi: 150, tatashe: 200, onion: 80, rodo: 20, palmOil: 50, crayfish: 20, dryFish: 30 }, SOUP],
  ["ogbono", "Ogbono soup", "soup|ogbono|ogbolo|obe apon|apon|draw soup|ogbonna soup|agbono", 1000, { ogbono: 100, palmOil: 40, crayfish: 25, onion: 40, rodo: 15, beef: 200, dryFish: 50 }, SOUP],
  ["okra-soup", "Okra soup", "soup|okro soup|okro|ila alasepo|ofe okwuru|obe ila|okra stew|miyan kubewa danye|seafood okra", 950, { okra: 450, palmOil: 45, crayfish: 20, onion: 50, rodo: 20, beef: 200, dryFish: 40, ugu: 60 }, SOUP],
  ["seafood-okra", "Seafood okra soup", "seafood okro|okra and seafood|fisherman okra", 950, { okra: 400, palmOil: 35, crayfish: 20, onion: 50, rodo: 20, prawns: 200, crab: 100, catfish: 150, ugu: 60 }, SOUP],
  ["ewedu", "Ewedu", "ewedu soup|jute leaf soup|obe ewedu|ewedu elegusi|ayoyo soup|miyan ayoyo", 420, { ewedu: 250, crayfish: 8, iru: 8 }, p({ "serving spoon": 40, serving: 110 })],
  ["gbegiri", "Gbegiri", "gbegiri soup|bean soup|beans soup|yoruba bean soup|miyan wake", 600, { peeledBeans: 150, palmOil: 25, crayfish: 10, onion: 30, rodo: 8, iru: 6 }, p({ "serving spoon": 40, serving: 120, bowl: 250 })],
  ["abula", "Abula", "ewedu and gbegiri|gbegiri and ewedu|amala abula soup", 300, {}, p({ serving: 300, bowl: 300 }), { ewedu: 110, gbegiri: 110, stew: 80 }],
  ["bitterleaf", "Bitterleaf soup", "bitter leaf soup|ofe onugbu|onugbu soup|onugbu|obe ewuro|ewuro|efo ewuro", 1450, { bitterleaf: 150, cocoyam: 250, palmOil: 90, beef: 300, dryFish: 60, stockfish: 60, crayfish: 40, rodo: 20 }, SOUP],
  ["oha", "Oha soup", "ofe oha|ora soup|ofe ora|uha soup|oha", 1250, { leaves: 150, cocoyam: 250, palmOil: 85, beef: 300, dryFish: 60, stockfish: 60, crayfish: 35, rodo: 20 }, SOUP],
  ["nsala", "Nsala soup", "white soup|ofe nsala|catfish white soup|afia efere", 1500, { yam: 180, catfish: 600, crayfish: 30, stockfish: 40, rodo: 20, iru: 8 }, SOUP],
  ["afang", "Afang soup", "afang|okazi soup|ofe okazi|ukazi soup", 1200, { leaves: 200, waterleaf: 400, palmOil: 110, beef: 300, shaki: 100, dryFish: 60, stockfish: 40, crayfish: 40, rodo: 15 }, SOUP],
  ["edikang-ikong", "Edikang ikong", "edikaikong|edikang ikong soup|edikaikong soup|edika ikong|edikang", 1200, { ugu: 450, waterleaf: 350, palmOil: 110, beef: 300, shaki: 100, dryFish: 60, stockfish: 40, crayfish: 40, rodo: 15 }, SOUP],
  ["vegetable-soup", "Nigerian vegetable soup", "soup|vegetable soup nigerian|ugu soup|ofe ugu|efo soup|green soup|ofe akwukwo nri", 1000, { ugu: 350, waterleaf: 150, palmOil: 70, beef: 200, dryFish: 40, crayfish: 25, onion: 60, rodo: 20 }, SOUP],
  ["efo-elegusi", "Efo elegusi", "efo riro elegusi|efo with egusi|vegetable and egusi", 1100, { spinach: 400, egusi: 100, tatashe: 150, onion: 80, rodo: 20, palmOil: 60, crayfish: 20, dryFish: 40, beef: 200 }, SOUP],
  ["efo-riro-meat", "Efo riro with meat", "efo and meat|efo riro and assorted|efo with ponmo|efo", 1150, { beef: 250, dryFish: 40 }, SOUP, { "efo-riro": 850 }],
  ["banga", "Banga soup", "ofe akwu|banga|banga stew|ofe akwu stew|palm nut soup|palm fruit soup|amiedi|izuwo", 1100, { palmFruit: 220, catfish: 300, dryFish: 40, crayfish: 25, onion: 50, rodo: 15 }, SOUP],
  ["ofe-owerri", "Ofe owerri", "owerri soup|ofe oweri", 1300, { ugu: 200, leaves: 100, cocoyam: 220, palmOil: 85, beef: 300, snail: 100, dryFish: 60, stockfish: 60, crayfish: 35 }, SOUP],
  ["black-soup", "Black soup", "omoebe|edo black soup|omo ebe|esan black soup", 1100, { leaves: 250, bitterleaf: 60, palmOil: 70, beef: 300, dryFish: 50, crayfish: 30, onion: 50, rodo: 20 }, SOUP],
  ["groundnut-soup", "Groundnut soup", "peanut soup|omisagwe|obe epa|miyan gyada|ofe ahuekere|peanut stew", 1200, { groundnutPaste: 150, tatashe: 120, tomato: 100, onion: 80, rodo: 15, chicken: 400, crayfish: 15, oil: 15 }, SOUP],
  ["atama", "Atama soup", "abak atama|atama|abak atama soup", 1100, { palmFruit: 220, leaves: 60, beef: 250, dryFish: 50, crayfish: 30, rodo: 15 }, SOUP],
  ["miyan-kuka", "Miyan kuka", "kuka soup|baobab soup|kuka", 1000, { kuka: 50, palmOil: 45, beef: 250, dryFish: 30, onion: 50, rodo: 15, iru: 15 }, SOUP],
  ["miyan-taushe", "Miyan taushe", "taushe|pumpkin soup nigerian|hausa pumpkin soup", 1150, { pumpkin: 350, sorrel: 80, spinach: 80, groundnut: 60, tatashe: 100, onion: 70, palmOil: 45, beef: 250, iru: 10 }, SOUP],
  ["miyan-kubewa", "Miyan kubewa", "dried okra soup|kubewa|orunla|obe orunla|ila gbigbe", 900, { dryOkra: 50, palmOil: 40, beef: 200, dryFish: 30, tomato: 80, onion: 50, rodo: 15, iru: 12 }, SOUP],
  ["miyan-yakuwa", "Miyan yakuwa", "yakuwa soup|sorrel soup|yakuwa", 900, { sorrel: 300, groundnut: 70, palmOil: 35, onion: 60, tomato: 60, rodo: 15, beef: 150 }, SOUP],
  ["fisherman-soup", "Fisherman soup", "fishermans soup|seafood soup nigerian|rivers native soup|native soup", 1300, { catfish: 400, prawns: 200, crab: 100, snail: 100, palmOil: 60, cocoyam: 100, crayfish: 30, rodo: 20, leaves: 40 }, SOUP],
  ["epeza", "Epeza", "ebira bean soup|epeza soup|ebira beans soup", 900, { beans: 180, palmOil: 45, onion: 50, rodo: 15, dryFish: 50, crayfish: 10 }, SOUP],

  // ----------------------------------------------------------- pepper soups
  ["goat-pepper-soup", "Goat meat pepper soup", "pepper soup|peppersoup|goat pepper soup|goat meat peppersoup|cow meat pepper soup|ngwo ngwo", 1500, { goat: 600, onion: 60, rodo: 20, crayfish: 10 }, PEPPER_SOUP],
  ["catfish-pepper-soup", "Catfish pepper soup", "point and kill|catfish peppersoup|fish pepper soup|pepper soup catfish|fish peppersoup", 1500, { catfish: 700, onion: 60, rodo: 20, crayfish: 10 }, PEPPER_SOUP],
  ["chicken-pepper-soup", "Chicken pepper soup", "chicken peppersoup|pepper soup chicken", 1500, { chicken: 600, onion: 60, rodo: 20, crayfish: 10 }, PEPPER_SOUP],
  ["assorted-pepper-soup", "Assorted pepper soup", "cow leg pepper soup|assorted peppersoup|shaki pepper soup|offal pepper soup", 1500, { shaki: 300, beef: 200, liver: 100, kidney: 60, onion: 60, rodo: 20 }, PEPPER_SOUP],
  ["ukodo", "Ukodo", "yam pepper soup|yam peppersoup|urhobo yam pepper soup", 1600, { yam: 500, goat: 450, onion: 60, rodo: 20, crayfish: 10 }, PEPPER_SOUP],

  // --------------------------------------------------------------- swallows
  ["amala", "Amala", "amala isu|amala dudu|black amala|yam flour swallow|amala and ewedu", 390, { yamFlour: 100 }, SWALLOW],
  ["amala-lafun", "Amala lafun", "white amala|lafun swallow|amala funfun|cassava amala|lafun", 370, { lafun: 105 }, SWALLOW],
  ["plantain-amala", "Plantain amala", "amala ogede|plantain swallow|plantain flour swallow|plantain fufu|unripe plantain swallow", 350, { plantainFlour: 105 }, SWALLOW],
  ["semo", "Semo", "semovita|semolina swallow|semo swallow|semolina nigerian|semo vita", 370, { semolina: 110 }, SWALLOW],
  ["wheat-swallow", "Wheat swallow", "wheat meal swallow|wheat fufu|wheatmeal|alkama|tuwon alkama", 340, { wholemeal: 110 }, SWALLOW],
  ["oat-swallow", "Oat swallow", "oat fufu|oatmeal swallow|oats swallow|oat meal swallow", 400, { oats: 110 }, SWALLOW],
  ["fufu", "Fufu", "akpu|loi loi|loiloi|santana|cooked fufu|cassava swallow|foofoo|foo foo|utara", 340, { fufuFlour: 103 }, SWALLOW],
  ["tuwo-shinkafa", "Tuwo shinkafa", "tuwo|tuwon shinkafa|rice swallow|rice fufu|mashed rice", 420, { rice: 130 }, SWALLOW],
  ["tuwo-masara", "Tuwo masara", "tuwon masara|corn swallow|corn flour swallow|maize swallow|tuwo maize|cornmeal swallow|ugali|nni oka", 370, { cornFlour: 110 }, SWALLOW],
  ["tuwo-dawa", "Tuwo dawa", "tuwon dawa|tuwon gero|millet swallow|guinea corn swallow|sorghum swallow", 360, { millet: 105 }, SWALLOW],
  ["starch", "Starch swallow", "usi|usin|starch|delta starch|ukhuniyen", 360, { cassavaFlour: 100, palmOil: 8 }, SWALLOW],
  ["cocoyam-fufu", "Cocoyam fufu", "cocoyam swallow|ede swallow|pounded cocoyam", 330, { cocoyam: 300 }, SWALLOW],
  ["soaked-garri", "Soaked garri", "garri and water|drinking garri|garri and sugar|garri and groundnut|cold garri|gari soakings|soak garri", 400, { garri: 60, sugar: 15, groundnut: 25 }, p({ serving: 400, bowl: 400, cup: 250 })],

  // ------------------------------------------------------------------- rice
  ["rice-and-stew", "Rice and stew", "white rice and stew|rice with stew|rice & stew|iresi ati obe", 400, { boiledRice: 300 }, p({ plate: 400, serving: 400 }), { stew: 100 }],
  ["rice-stew-chicken", "Rice and chicken stew", "rice stew and chicken|rice and chicken|rice with chicken stew", 480, { boiledRice: 300 }, p({ plate: 480, serving: 480 }), { "chicken-stew": 180 }],
  ["ofada-rice", "Ofada rice and sauce", "ofada and ayamase|ofada rice and ayamase|ofada rice and stew", 430, { ofada: 110 }, p({ wrap: 430, plate: 430, serving: 430 }), { ayamase: 130 }],
  ["coconut-rice", "Coconut rice", "nigerian coconut rice|coconut jollof", 850, { rice: 250, coconutMilk: 250, tomato: 80, onion: 60, rodo: 15, crayfish: 15, prawns: 60 }, RICE],
  ["native-jollof", "Native jollof rice", "native rice|palm oil rice|iwuk edesi|palm oil jollof|local jollof|village rice|concoction rice|iresi concoction|palm jollof", 850, { rice: 250, palmOil: 50, tatashe: 120, onion: 70, rodo: 20, dryFish: 50, crayfish: 20, ugu: 50, iru: 10 }, RICE],
  ["smoky-jollof-chicken", "Jollof rice and chicken", "jollof and chicken|party jollof and chicken|jollof with chicken", 420, { }, p({ plate: 420, serving: 420 }), { jollof: 300, "fried-chicken": 120 }],
  ["fried-rice-chicken", "Fried rice and chicken", "fried rice with chicken|nigerian fried rice and chicken", 420, { }, p({ plate: 420, serving: 420 }), { "fried-rice": 300, "fried-chicken": 120 }],
  ["rice-and-beans", "Rice and beans", "white rice and beans|iresi ati ewa|waakye|rice beans", 830, { rice: 180, beans: 100 }, RICE],
  ["jollof-rice-beans", "Jollof rice and beans", "beans jollof rice|jollof beans and rice", 900, { rice: 180, beans: 100, tomato: 100, paste: 40, tatashe: 60, onion: 70, rodo: 15, oil: 40 }, RICE],
  ["jollof-spaghetti", "Jollof spaghetti", "spaghetti jollof|spag jollof|jollof pasta|nigerian spaghetti|native spaghetti|stir fry spaghetti|spaghetti nigerian", 780, { spaghetti: 550, tomato: 100, paste: 40, tatashe: 60, onion: 70, rodo: 15, oil: 40 }, RICE],
  ["spaghetti-stew", "Spaghetti and stew", "spag and stew|spaghetti with stew|pasta and stew|macaroni and stew", 400, { spaghetti: 290 }, p({ plate: 400, serving: 400 }), { stew: 110 }],
  ["masa", "Masa", "waina|masa rice cake|sinasir", 420, { rice: 220, oil: 22, sugar: 15, yeast: 3 }, p({ piece: 45, serving: 135 })],

  // --------------------------------------------------- yam, plantain, tubers
  ["asaro", "Yam porridge", "asaro|asaro elepo|yam pottage|yam pottage nigerian|porridge yam|ebe|awai|mashed yam", 1050, { yam: 700, palmOil: 55, tatashe: 120, onion: 70, rodo: 15, crayfish: 20, dryFish: 40, ugu: 40 }, POTTAGE],
  ["yam-and-egg", "Yam and egg", "yam and eggs|yam and egg sauce|boiled yam and egg|yam with egg", 420, { yam: 270 }, p({ plate: 420, serving: 420 }), { "egg-stew": 150 }],
  ["yam-and-stew", "Yam and stew", "boiled yam and stew|yam with stew", 370, { yam: 270 }, p({ plate: 370, serving: 370 }), { stew: 100 }],
  ["fried-yam", "Fried yam", "dundun|yam chips|dun dun|fried yam chips|yamarita|yam fries|doya", 380, { yam: 500, oil: 32 }, p({ piece: 40, serving: 200, plate: 250 })],
  ["roasted-yam", "Roasted yam", "roast yam|isu sisun|roasted yam and palm oil|ji ahuru|smoked yam", 420, { yam: 500 }, p({ piece: 90, serving: 200 })],
  ["boiled-yam", "Boiled yam", "yam|white yam|isu|isu sise|cooked yam|ji", 500, { yam: 480 }, p({ piece: 80, slice: 80, serving: 200 })],
  ["ojojo", "Ojojo", "water yam fritters|water yam balls|ewura fritters", 420, { waterYam: 450, onion: 40, rodo: 15, crayfish: 10, oil: 45 }, p({ piece: 35, ball: 35, serving: 140 })],
  ["ikokore", "Ikokore", "ifokore|water yam porridge|ikokore ijebu", 1050, { waterYam: 600, palmOil: 55, tatashe: 120, onion: 60, rodo: 15, dryFish: 60, crayfish: 20 }, POTTAGE],
  ["boli", "Boli", "bole|roasted plantain|roast plantain|grilled plantain|boli and epa|plantain roasted", 145, { ripePlantain: 180 }, p({ piece: 145, serving: 145 })],
  ["boli-epa", "Boli and groundnut", "boli and groundnuts|bole and groundnut|roasted plantain and groundnut", 185, { groundnut: 40 }, EACH(185), { boli: 145 }],
  ["bole-fish", "Bole and fish", "boli and fish|port harcourt bole|roasted plantain and fish|bole and pepper sauce", 380, { titus: 170, palmOil: 15 }, p({ plate: 380, serving: 380 }), { boli: 180, "ata-dindin": 50 }],
  ["dodo", "Dodo", "plantain|fried plantain|plantain fried|fried ripe plantain|plantain dodo|dodo ikire|kelewele", 400, { ripePlantain: 550, oil: 37 }, p({ piece: 15, slice: 15, serving: 120, plate: 200 })],
  ["dodo-egg", "Plantain and egg", "dodo and egg|fried plantain and egg|plantain and eggs|plantain and egg sauce", 300, { }, p({ plate: 300, serving: 300 }), { dodo: 160, "egg-stew": 140 }],
  ["plantain-porridge", "Plantain porridge", "plantain pottage|unripe plantain porridge|unripe plantain pottage|porridge plantain", 1000, { greenPlantain: 600, palmOil: 50, tatashe: 100, onion: 60, rodo: 15, crayfish: 20, dryFish: 50, ugu: 60 }, POTTAGE],
  ["plantain-chips", "Plantain chips", "ipekere|kpekere|unripe plantain chips|plantain crisps", 270, { greenPlantain: 500, oil: 70 }, p({ pack: 50, handful: 25, serving: 50 })],
  ["sweet-potato-fried", "Fried sweet potato", "sweet potato chips nigerian|fried potato and egg|anamo dindin|fried anamo", 370, { sweetPotato: 500, oil: 35 }, p({ piece: 25, serving: 150 })],
  ["cocoyam-porridge", "Cocoyam porridge", "cocoyam pottage|koko pottage|ede pottage|ebiripo", 1000, { cocoyam: 600, palmOil: 50, tatashe: 100, onion: 60, rodo: 15, crayfish: 20, dryFish: 50, ugu: 40 }, POTTAGE],

  // ------------------------------------------------------------------ beans
  ["ewa-riro", "Beans porridge", "ewa riro|beans pottage|porridge beans|stewed beans|cooked beans with palm oil|jollof beans|nigerian beans|bean porridge|ewa olepo", 900, { beans: 250, palmOil: 55, tatashe: 80, onion: 80, rodo: 15, crayfish: 15 }, POTTAGE],
  ["ewa-agoyin", "Ewa agoyin", "ewa aganyin|ewa agayin|agoyin beans|beans and agoyin sauce|mashed beans and pepper sauce|ewa goin", 800, { beans: 230, palmOil: 65, rodo: 20, chilliPowder: 15, onion: 120, crayfish: 8 }, p({ "serving spoon": 60, serving: 280, plate: 300 })],
  ["beans-plantain", "Beans and plantain", "beans and dodo|beans with plantain|ewa ati dodo|ewa and dodo", 400, { }, p({ plate: 400, serving: 400 }), { "ewa-riro": 280, dodo: 120 }],
  ["bread-and-beans", "Bread and beans", "ewa ati bread|agege bread and beans|bread and ewa agoyin|beans and bread", 380, { bread: 130 }, p({ plate: 380, serving: 380 }), { "ewa-agoyin": 250 }],
  ["adalu", "Adalu", "beans and corn|corn and beans|beans and sweetcorn nigerian|adalu beans", 950, { beans: 180, corn: 220, palmOil: 50, tatashe: 60, onion: 70, rodo: 15, crayfish: 15 }, POTTAGE],
  ["yam-and-beans", "Yam and beans", "beans and yam|ewa ati isu|ji na agwa|yam beans", 1000, { beans: 180, yam: 350, palmOil: 50, onion: 60, rodo: 15, crayfish: 15 }, POTTAGE],
  ["moi-moi-egg", "Moi moi with egg and fish", "moi moi elemi meje|moi moi with egg|moi moi and egg|moimoi with fish|special moi moi", 800, { beans: 200, tatashe: 80, onion: 40, rodo: 15, oil: 40, egg: 110, titus: 90, crayfish: 10 }, p({ wrap: 180, piece: 150, serving: 200 })],
  ["akara-pap", "Akara and pap", "pap and akara|akamu and akara|ogi and akara|akara and akamu|akara and ogi", 520, { }, p({ serving: 520, bowl: 520 }), { akara: 120, pap: 400 }],
  ["akara-bread", "Akara and bread", "bread and akara|akara burger|akara sandwich", 250, { bread: 130 }, EACH(250), { akara: 120 }],
  ["ekuru", "Ekuru", "ofuloju|white moi moi|ekuru funfun", 560, { peeledBeans: 200 }, p({ wrap: 150, serving: 200 })],
  ["okpa", "Okpa", "okpa di oku|bambara pudding|okpa wawa|gurjiya", 800, { bambara: 250, palmOil: 50, rodo: 15 }, p({ wrap: 250, piece: 250, serving: 250 })],
  ["apapa", "Apapa", "ebira moi moi|apapa anebira|ebira apapa|oole", 620, { beans: 200, palmOil: 35, onion: 40, rodo: 15, crayfish: 12 }, p({ wrap: 180, piece: 150, serving: 200 })],
  ["danwake", "Danwake", "dan wake|bean dumplings|hausa bean dumplings", 700, { beans: 130, cornFlour: 80, kuka: 8, oil: 25, onion: 40, chilliPowder: 5 }, p({ serving: 250, plate: 300 })],
  ["fio-fio", "Fio fio", "pigeon pea and cocoyam|fiofio|achicha|achicha ede|agbugbu|echicha", 900, { pigeonPea: 180, cocoyam: 250, palmOil: 55, onion: 50, rodo: 15 }, POTTAGE],

  // ----------------------------------------------------------- pap and corn
  ["pap", "Pap", "akamu|ogi|koko|pap akamu|ogi funfun|white pap|eko mimu|corn pap|maize pap|ogi baba|brown pap|yellow pap|guinea corn pap", 1000, { cornFlour: 85 }, PAP],
  ["pap-milk-sugar", "Pap with milk and sugar", "akamu with milk|pap and milk|ogi with milk and sugar|sweet pap|akamu and milk", 440, { tinMilk: 25, sugar: 15 }, p({ bowl: 440, serving: 440, cup: 250 }), { pap: 400 }],
  ["moi-moi-pap", "Pap and moi moi", "moi moi and pap|akamu and moi moi|ogi and moi moi|moi moi and akamu", 550, { }, p({ serving: 550 }), { pap: 400, "moi-moi": 150 }],
  ["eko", "Eko", "agidi|agidi white|solid pap|eko tutu|ijobu|kafa|corn agidi|akasan", 520, { cornFlour: 70 }, p({ wrap: 200, piece: 200, serving: 400 })],
  ["agidi-jollof", "Agidi jollof", "jollof agidi|agidi jellof", 650, { cornFlour: 110, tatashe: 80, tomato: 60, onion: 40, oil: 25, crayfish: 12, beef: 60 }, p({ wrap: 200, serving: 200 })],
  ["ogidigbo", "Ogidigbo", "corn moi moi|corn moimoi|igala corn pudding|sapala|ekoki|moi moi oka|abari", 700, { corn: 450, tatashe: 60, onion: 50, rodo: 12, palmOil: 35, crayfish: 12 }, p({ wrap: 180, serving: 200 })],
  ["custard", "Custard", "nigerian custard|custard and milk|checkers custard|lady b custard|bird custard|custard with milk and sugar", 520, { custardPowder: 45, milkPowder: 20, sugar: 15 }, PAP],
  ["roasted-corn", "Roasted corn", "roast corn|agbado sisun|grilled corn|corn on fire|roasted maize|agbado|oka ahuru", 170, { corn: 220 }, p({ piece: 120, cob: 120, serving: 120 })],
  ["boiled-corn", "Boiled corn", "corn|cooked corn|langbe|agbado sise|fresh corn|boiled maize", 200, { corn: 200 }, p({ piece: 120, cob: 120, serving: 120 })],
  ["corn-coconut", "Corn and coconut", "corn and pear|roasted corn and coconut|boiled corn and coconut", 160, { coconut: 40 }, EACH(160), { "boiled-corn": 120 }],
  ["fura-da-nono", "Fura da nono", "fura de nunu|fura and nono|fura da nunu|fura", 520, { millet: 90, nono: 330, sugar: 20 }, DRINK],
  ["dambu", "Dambu", "dambun masara|dambun shinkafa|dambu nama rice", 700, { cornFlour: 220, leaves: 80, onion: 60, tatashe: 40, oil: 35, groundnut: 25 }, POTTAGE],

  // -------------------------------------------------------- abacha and salads
  ["abacha", "Abacha", "african salad|abacha and ugba|abacha ncha|igbo salad|abacha with fish", 650, { cassava: 350, palmOil: 60, crayfish: 20, gardenEgg: 60, onion: 40, rodo: 15, stockfish: 40, titus: 80, leaves: 20 }, p({ serving: 250, plate: 300 })],
  ["nigerian-salad", "Nigerian salad", "nigerian party salad|party salad|salad cream salad|salad nigerian", 900, { cabbage: 200, carrot: 120, cucumber: 100, tomato: 100, egg: 110, mayo: 90 }, p({ "serving spoon": 50, serving: 150, bowl: 250 }), { "baked-beans": 200 }],
  ["moin-coleslaw", "Nigerian coleslaw", "coleslaw nigerian|party coleslaw", 450, { cabbage: 250, carrot: 130, mayo: 65, sugar: 8 }, p({ "serving spoon": 40, serving: 80 })],

  // -------------------------------------------------------- meat, fish, eggs
  ["fried-chicken", "Nigerian fried chicken", "fried chicken nigerian|adie dindin|party chicken|peppered chicken|adie|chicken laps|chicken lap", 450, { chicken: 600, oil: 5 }, p({ piece: 120, serving: 120 })],
  ["fried-turkey", "Fried turkey", "peppered turkey|turkey nigerian|tolotolo|turkey wings nigerian", 390, { turkey: 600, oil: 20 }, p({ piece: 150, serving: 150 })],
  ["fried-beef", "Fried beef", "fried meat|eran dindin|peppered beef|beef nigerian|peppered meat|cow meat|party meat", 330, { beef: 600, oil: 12 }, MEAT(35)],
  ["boiled-beef", "Boiled beef", "boiled meat|eran|nama|anu|cooked beef|meat in soup", 330, { beef: 550 }, MEAT(35)],
  ["fried-goat", "Fried goat meat", "goat meat|peppered goat meat|eran ewure|boiled goat meat|ogunfe", 340, { goat: 550, oil: 8 }, MEAT(40)],
  ["asun", "Asun", "peppered smoked goat|spicy goat meat|smoked goat meat", 450, { goat: 600, tatashe: 60, rodo: 40, onion: 80, oil: 25 }, p({ serving: 150, plate: 200 })],
  ["suya", "Suya", "beef suya|tsire|suya meat|stick meat", 450, { beef: 550, groundnutCake: 45, oil: 20, chilliPowder: 6, onion: 20 }, p({ stick: 60, serving: 120, wrap: 150 })],
  ["nkwobi", "Nkwobi", "isi ewu|isiewu|cow foot|cow leg", 850, { shaki: 300, goat: 400, palmOil: 70, onion: 60, rodo: 20, crayfish: 10 }, p({ serving: 200, plate: 300 })],
  ["peppered-gizzard", "Peppered gizzard", "gizzard|fried gizzard|gizzards nigerian|iwe", 480, { gizzard: 550, tatashe: 60, rodo: 20, onion: 60, oil: 25 }, p({ piece: 20, stick: 80, serving: 120 })],
  ["peppered-snail", "Peppered snail", "snail|igbin|fried snail|snails nigerian|congo meat|ejula", 470, { snail: 500, tatashe: 80, rodo: 25, onion: 60, oil: 30 }, p({ piece: 60, serving: 120 })],
  ["shaki", "Boiled shaki", "shaki|tripe nigerian|towel meat|cow tripe|assorted meat|abodi|saki", 350, { shaki: 490 }, MEAT(35)],
  ["dambu-nama", "Dambu nama", "dambun nama|meat floss|beef floss", 215, { beef: 600, oil: 15, onion: 30, chilliPowder: 5 }, p({ tablespoon: 8, handful: 20, serving: 40 })],
  ["fried-fish", "Fried fish", "eja dindin|fried titus|fried mackerel|titus|titus fish|fried croaker|croaker|eja", 430, { titus: 550, oil: 10 }, p({ piece: 100, serving: 100 })],
  ["fried-hake", "Fried panla", "panla|stock fish panla|hake nigerian|fried hake|eja panla", 390, { hake: 550, oil: 30 }, p({ piece: 80, serving: 100 })],
  ["fried-tilapia", "Fried tilapia", "tilapia nigerian|epiya|peppered tilapia", 390, { tilapia: 550, oil: 30 }, p({ piece: 150, "whole fish": 250, serving: 150 })],
  ["barbecue-fish", "Barbecue catfish", "bbq fish|roasted fish|grilled catfish nigerian|barbecue fish|grilled fish nigerian|roasted catfish|catfish|eja aro", 480, { catfish: 700, oil: 25, tatashe: 40, onion: 30 }, p({ piece: 150, serving: 250, "whole fish": 400 })],
  ["nigerian-fried-egg", "Nigerian fried egg", "fried egg nigerian|egg and onion|nigerian omelette|omelette nigerian|eyin dindin|fried eggs with tomatoes", 170, { egg: 110, tomato: 35, onion: 25, rodo: 5, oil: 12 }, p({ serving: 170, egg: 85 })],

  // --------------------------------------------------------------- noodles
  ["indomie", "Indomie (cooked)", "indomie|indomie noodles|cooked indomie|indomie chicken|indomie onion|indomie small pack|noodles nigerian|supreme noodles|minimie|chikki noodles", 200, { noodles: 68 }, p({ pack: 200, serving: 200, plate: 400, bowl: 400 })],
  ["indomie-egg", "Indomie and egg", "indomie with egg|noodles and egg|indomie and fried egg|indomie and eggs", 460, { egg: 110, oil: 6 }, p({ plate: 460, serving: 460, bowl: 460 }), { indomie: 350 }],
  ["indomie-stir-fry", "Indomie stir fry", "fried indomie|stir fry indomie|jollof indomie|indomie jollof|indomie and vegetables|indomie and sausage", 480, { egg: 55, carrot: 30, greenPepper: 30, onion: 30, oil: 12 }, p({ plate: 480, serving: 480 }), { indomie: 360 }],

  // ------------------------------------------------------ bread and breakfast
  ["bread-and-egg", "Bread and egg", "bread and eggs|bread and fried egg|egg sandwich nigerian", 300, { bread: 130 }, p({ serving: 300, plate: 300 }), { "nigerian-fried-egg": 170 }],
  ["bread-and-tea", "Bread and tea", "tea and bread|bread and beverage|bread and milo", 380, { bread: 130 }, p({ serving: 380 }), { "milo-tea": 250 }],
  ["milo-tea", "Milo tea with milk and sugar", "beverage tea|tea with milk and milo|bournvita tea|milo drink|tea nigerian|milo with milk|bournvita with milk|cup of milo", 250, { cocoaDrink: 15, tinMilk: 25, sugar: 10 }, p({ cup: 250, mug: 300, serving: 250 })],
  ["lipton-milk", "Lipton tea with milk and sugar", "lipton|lipton tea|tea milk and sugar", 250, { tinMilk: 25, sugar: 10 }, p({ cup: 250, mug: 300, serving: 250 })],

  // ----------------------------------------------------------- small chops
  ["puff-puff", "Puff puff", "puffpuff|puff-puff|bofrot|small chops|mikate", 640, { flour: 330, sugar: 75, yeast: 6, oil: 65 }, p({ piece: 35, ball: 35, serving: 140 })],
  ["buns", "Nigerian buns", "buns|egg buns|crunchy buns", 480, { flour: 280, sugar: 60, margarine: 30, egg: 50, milkPowder: 10, oil: 50 }, p({ piece: 60, serving: 120 })],
  ["chin-chin", "Chin chin", "chinchin|chin-chin|minchi", 560, { flour: 380, sugar: 70, margarine: 60, egg: 50, milkPowder: 15, oil: 50 }, p({ handful: 30, pack: 50, cup: 100, serving: 50 })],
  ["meat-pie", "Nigerian meat pie", "meat pie|meatpie|beef pie nigerian|mr biggs meat pie", 1130, { flour: 380, margarine: 170, egg: 50, mince: 250, potato: 200, carrot: 70, onion: 60, oil: 10 }, EACH(120)],
  ["chicken-pie", "Nigerian chicken pie", "chicken pie nigerian|chickenpie", 1090, { flour: 380, margarine: 170, egg: 50, chicken: 280, potato: 180, carrot: 70, onion: 60, milk: 40 }, EACH(120)],
  ["fish-pie", "Nigerian fish pie", "fish pie nigerian|fish roll|fishpie", 760, { flour: 380, margarine: 110, sugar: 30, egg: 50, titus: 170, onion: 50, oil: 40 }, EACH(90)],
  ["egg-roll", "Egg roll", "nigerian egg roll|eggroll|egg rolls nigerian", 620, { flour: 260, sugar: 40, margarine: 35, yeast: 3, egg: 250, oil: 45 }, EACH(125)],
  ["plantain-mosa", "Plantain mosa", "mosa|plantain puff puff", 520, { ripePlantain: 280, flour: 130, sugar: 15, yeast: 4, oil: 50 }, p({ piece: 25, serving: 125 })],
  ["shawarma", "Chicken shawarma", "shawarma|beef shawarma|nigerian shawarma|shawarma with sausage", 380, { pitta: 100, chicken: 130, cabbage: 60, carrot: 25, mayo: 35, ketchup: 15, oil: 5 }, p({ wrap: 380, serving: 380 }), { sausage: 50 }],
  ["kuli-kuli", "Kuli kuli", "kulikuli|groundnut cake|kwuli kwuli|karakoo", 220, { groundnutCake: 200, oil: 25 }, p({ piece: 10, handful: 30, serving: 40 })],
  ["dankwa", "Donkwa", "dankwa|donkwa|tanfiri|zowe", 290, { cornFlour: 130, groundnut: 110, sugar: 45, chilliPowder: 3 }, p({ ball: 30, piece: 30, serving: 60 })],
  ["kokoro", "Kokoro", "kokoro snack|corn sticks|corn snack nigerian|ipekere agbado", 310, { cornFlour: 250, sugar: 25, oil: 55 }, p({ piece: 10, pack: 50, serving: 50 })],
  ["gurundi", "Coconut candy", "gurudi|coconut chips|baba dudu|coconut candy nigerian", 330, { coconut: 220, sugar: 200 }, p({ piece: 15, serving: 45 })],
  ["awara", "Awara (fried tofu)", "beske|awara|tofu nigerian|soya bean cake|soybean cake", 330, { soya: 130, oil: 40 }, p({ piece: 30, stick: 90, serving: 90 })],

  ["cornflakes-milk", "Cornflakes with milk and sugar", "cornflakes and milk|corn flakes with milk|conflakes", 175, { milk: 135, sugar: 8 }, p({ bowl: 175, serving: 175 }), { cornflakes: 32 }],
  ["golden-morn-bowl", "Golden Morn with milk", "golden morn and milk|bowl of golden morn|goldenmorn with milk", 260, { milkPowder: 15, sugar: 8 }, p({ bowl: 260, serving: 260 }), { "golden-morn": 50 }],

  // ----------------------------------------------------------------- drinks
  ["kunu", "Kunu", "kunun zaki|kunu zaki|kunun gyada|kunu aya|kunnu|kunun tsamiya|millet drink", 1000, { millet: 80, sugar: 55, ginger: 8, sweetPotato: 20 }, DRINK],
  ["zobo", "Zobo", "zobo drink|zoborodo|hibiscus drink|sobo|soborodo|bissap", 1000, { sugar: 80, ginger: 8 }, DRINK],
  ["tigernut-milk", "Tiger nut milk", "tigernut drink|tiger nut drink|kunun aya|tigernut milk|ofio drink|aki hausa drink", 1000, { tigerNut: 80, sugar: 30, coconut: 15 }, DRINK],
  ["chapman", "Chapman", "chapman drink|nigerian chapman", 1000, { sugar: 105 }, DRINK],
];

/** Lab rows that dishes above reuse whole. */
const FROM_LAB: Record<string, string> = {
  "baked-beans": "13-532",
  sausage: "19-509",
  cornflakes: "01_182",
  "golden-morn": "label:golden-morn",
};

export const NIGERIAN_DISHES: RecipeSpec[] = ROWS.map(
  ([key, name, aliases, cookedYieldG, ingredients, , from = {}]) => ({
    sourceRef: `recipe:${key}`,
    name,
    aliases: aliases.split("|"),
    cookedYieldG,
    ...(ESTIMATES.has(key) ? { confidence: "estimate" as const } : {}),
    ingredients: [
      ...Object.entries(from).map(([dish, grams]) => ({
        ref: FROM_LAB[dish] ?? `recipe:${dish}`,
        grams,
        role: "base" as const,
      })),
      ...Object.entries(ingredients).map(([ing, grams]) => ({
        ref: ING[ing as Ing],
        grams,
        ...(OILS.has(ing) ? { role: "oil" as const } : {}),
      })),
    ],
  }),
);

export const NIGERIAN_DISH_PORTIONS: Record<string, PortionSpec[]> = Object.fromEntries(
  ROWS.map(([key, , , , , portions]) => [`recipe:${key}`, portions]),
);
