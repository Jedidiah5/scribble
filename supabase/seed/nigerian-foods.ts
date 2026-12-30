/**
 * Names people type, mapped onto WAFCT 2019 and CoFID 2021 rows. Nutrient
 * values stay on the lab rows; nothing is invented here. Cooked dishes live in
 * nigerian-recipes.ts and nigerian-dishes.ts, so a name like "amala" must not
 * point at dry flour, which has four times the calories.
 */

import type { PortionSpec } from "./food-portions";

export type NigerianAliasSeed = {
  /** WAFCT (`12_345`) or CoFID (`12-345`) food code. */
  ref: string;
  aliases: string[];
  portions?: PortionSpec[];
};

export const NIGERIAN_ALIAS_SEEDS: NigerianAliasSeed[] = [
  // Swallows / staples
  {
    ref: "02_039",
    aliases: ["garri", "gari", "white garri", "cassava garri"],
  },
  {
    ref: "02_038",
    aliases: ["lafun flour", "alibo", "elubo lafun", "cassava flour fermented"],
  },
  {
    ref: "02_036",
    aliases: ["yam flour", "elubo", "elubo isu", "amala flour", "amala powder"],
  },
  {
    ref: "02_035",
    aliases: ["iyan", "pounded yam", "poundo", "poundo yam", "pounded yam swallow", "nri ji", "sakwara"],
  },
  {
    ref: "02_040",
    aliases: ["dry fufu", "fufu flour", "fufu powder", "poundo flour"],
  },
  {
    ref: "02_041",
    aliases: ["wet fufu", "fufu paste"],
  },

  // Plantain / dodo
  {
    ref: "02_084",
    aliases: ["deep fried plantain"],
  },
  {
    ref: "02_042",
    aliases: ["raw plantain", "ripe plantain", "ogede"],
  },

  // Rice
  {
    ref: "01_038",
    aliases: ["white rice", "boiled rice", "rice", "iresi", "osikapa", "shinkafa"],
  },
  {
    ref: "01_037",
    aliases: ["raw white rice", "uncooked rice"],
  },
  {
    ref: "01_035",
    aliases: ["brown rice"],
  },

  // Beans / cowpea
  {
    ref: "03_004",
    aliases: ["dry beans", "raw beans", "uncooked beans", "cowpea", "black eye beans"],
  },
  {
    ref: "03_007",
    aliases: ["beans", "ewa", "wake", "agwa", "boiled beans", "cooked beans", "ewa tutu", "white beans boiled"],
  },

  // Seeds / soup bases
  {
    ref: "06_013",
    aliases: ["egusi seed", "egusi seeds", "ground egusi", "melon seed", "egusi melon"],
  },
  {
    ref: "04_017",
    aliases: ["okra", "raw okra", "lady finger"],
  },
  {
    ref: "04_077",
    aliases: ["dried okra", "okra powder", "djoumblé"],
  },

  // Greens (efo stand-ins)
  {
    ref: "04_057",
    aliases: ["spinach", "efo tete", "green leaf", "alefo"],
  },
  {
    ref: "04_053",
    aliases: ["ugu", "ugwu", "pumpkin leaf", "pumpkin leaves"],
  },

  // Oils
  {
    ref: "11_004",
    aliases: ["palm oil", "red palm oil", "oil palm"],
  },
  {
    ref: "11_003",
    aliases: ["groundnut oil", "peanut oil", "vegetable oil groundnut"],
  },

  // Proteins / flavour
  {
    ref: "09_057",
    aliases: ["crayfish", "dried crayfish", "ground crayfish", "dried shrimp", "ede", "oporo"],
  },
  {
    ref: "07_011",
    aliases: ["grilled beef", "lean beef grilled", "balangu", "roasted beef nigerian"],
  },
  {
    ref: "07_035",
    aliases: ["grilled chicken", "chicken breast grilled"],
  },

  // Packaged
  {
    ref: "01_077",
    aliases: ["indomie dry", "raw indomie", "instant noodles", "noodles dry"],
  },
  {
    ref: "01_103",
    aliases: ["boiled indomie", "instant noodles cooked", "indomie without seasoning"],
  },

  // Sauce building blocks
  {
    ref: "04_066",
    aliases: ["tomato paste", "tin tomatoes paste"],
  },
  {
    ref: "04_021",
    aliases: ["tomato", "fresh tomato"],
  },
  {
    ref: "04_018",
    aliases: ["onion", "fresh onion"],
  },
  {
    ref: "04_046",
    aliases: ["pepper", "chilli", "ata", "fresh chilli"],
  },

  // Rice
  { ref: "01_068", aliases: ["ofada", "ofada rice", "local rice", "unpolished rice", "abakaliki rice"], portions: [{ unitName: "serving spoon", grams: 50 }, { unitName: "cup", grams: 160 }, { unitName: "serving", grams: 200 }] },

  // Pap and porridge
  { ref: "01_102", aliases: ["hausa koko", "koko gero", "kunun gero", "kunu gero", "millet pap", "spicy millet porridge"], portions: [{ unitName: "cup", grams: 250 }, { unitName: "bowl", grams: 500 }] },
  { ref: "01_097", aliases: ["fura balls", "millet balls", "dakuwa gero"], portions: [{ unitName: "ball", grams: 60 }] },
  { ref: "01_133", aliases: ["quaker oats", "oats porridge", "oat meal"], portions: [{ unitName: "bowl", grams: 300 }, { unitName: "cup", grams: 240 }] },

  // Bread and snacks
  { ref: "01_045", aliases: ["agege bread", "nigerian bread", "sardine bread", "bread loaf", "buredi", "burodi", "butter bread"], portions: [{ unitName: "slice", grams: 40 }, { unitName: "serving", grams: 120 }] },
  { ref: "17-692", aliases: ["guguru", "pop corn"], portions: [{ unitName: "handful", grams: 6 }, { unitName: "cup", grams: 8 }, { unitName: "pack", grams: 25 }] },

  // CoFID's sausage roll stands in for Gala, whose maker publishes no figures
  { ref: "19-468", aliases: ["gala", "gala sausage roll", "superbite", "bigi sausage roll", "rite sausage", "beefie sausage roll"], portions: [{ unitName: "piece", grams: 70 }] },
  { ref: "11-849", aliases: ["nigerian doughnut", "doughnut nigerian", "jam doughnut"], portions: [{ unitName: "piece", grams: 75 }] },
  { ref: "19-518", aliases: ["scotch egg", "scotch egg nigerian"], portions: [{ unitName: "piece", grams: 110 }] },

  // Tubers
  { ref: "02_003", aliases: ["boiled cassava", "ege", "gbaguda", "rogo", "cassava"], portions: [{ unitName: "piece", grams: 100 }, { unitName: "serving", grams: 200 }] },
  { ref: "02_006", aliases: ["boiled cocoyam", "cocoyam", "koko yam", "ede bibio", "gwaza"], portions: [{ unitName: "piece", grams: 80 }, { unitName: "serving", grams: 200 }] },
  { ref: "02_023", aliases: ["boiled sweet potato", "anamo", "kukunduku", "odunkun", "dankali"], portions: [{ unitName: "piece", grams: 100 }, { unitName: "serving", grams: 200 }] },
  { ref: "02_059", aliases: ["boiled plantain", "ogede sise", "boiled ripe plantain"], portions: [{ unitName: "piece", grams: 130 }, { unitName: "serving", grams: 200 }] },
  { ref: "02_064", aliases: ["boiled unripe plantain", "unripe plantain", "green plantain"], portions: [{ unitName: "piece", grams: 130 }, { unitName: "serving", grams: 200 }] },
  { ref: "02_026", aliases: ["tiger nut", "tiger nuts", "tigernut", "aya", "ofio", "aki hausa"], portions: [{ unitName: "handful", grams: 30 }, { unitName: "cup", grams: 140 }] },

  // Nuts and seeds
  { ref: "03_001", aliases: ["bambara nut", "bambara beans", "okpa flour", "epa roro", "okpa beans"], portions: [{ unitName: "cup", grams: 180 }] },
  { ref: "06_010", aliases: ["groundnut", "groundnuts", "peanut raw", "epa", "gyada", "roasted groundnut", "roasted groundnuts", "ahuekere"], portions: [{ unitName: "handful", grams: 30 }, { unitName: "cup", grams: 145 }, { unitName: "wrap", grams: 50 }] },
  { ref: "06_026", aliases: ["ose oji", "okwa ose oji", "groundnut paste", "peanut butter nigerian"], portions: [{ unitName: "tablespoon", grams: 20 }] },
  { ref: "06_002", aliases: ["coconut", "agbon", "aku bekee", "fresh coconut"], portions: [{ unitName: "piece", grams: 15 }, { unitName: "cup", grams: 80 }] },
  { ref: "06_008", aliases: ["ogbono seed", "ogbono seeds", "ground ogbono", "dikanut"], portions: [{ unitName: "cooking spoon", grams: 12 }] },
  { ref: "06_018", aliases: ["kola nut", "kolanut", "obi", "oji", "goro"], portions: [{ unitName: "piece", grams: 15 }] },
  { ref: "06_032", aliases: ["bitter kola", "bitterkola", "orogbo", "aki ilu", "akuilu"], portions: [{ unitName: "piece", grams: 10 }] },
  { ref: "06_001", aliases: ["cashew nigerian", "cashew nuts nigerian", "kaju"], portions: [{ unitName: "handful", grams: 30 }] },

  // Vegetables
  { ref: "04_074", aliases: ["garden egg", "garden eggs", "igba", "afufa", "african eggplant", "anara"], portions: [{ unitName: "piece", grams: 40 }] },
  { ref: "04_022", aliases: ["bitter leaf", "bitterleaf leaves"] },
  { ref: "04_038", aliases: ["ewedu leaf", "ewedu leaves", "jute leaves", "ahihara"] },
  { ref: "04_078", aliases: ["waterleaf", "water leaf", "gbure", "mgbolodi"] },
  { ref: "04_011", aliases: ["moringa", "moringa leaves", "zogale", "ewe igbale"] },

  // Fruit
  { ref: "05_053", aliases: ["agbalumo", "udara", "african star apple", "udala", "agwaluma"], portions: [{ unitName: "piece", grams: 40 }] },
  { ref: "05_017", aliases: ["pawpaw", "paw paw", "ibepe", "gwanda"], portions: [{ unitName: "slice", grams: 150 }, { unitName: "cup", grams: 145 }] },
  { ref: "05_054", aliases: ["soursop", "sour sop", "sawasop", "shawashawa"], portions: [{ unitName: "cup", grams: 225 }] },
  { ref: "05_010", aliases: ["guava", "gova", "goba", "gwaiba"], portions: [{ unitName: "piece", grams: 90 }] },
  { ref: "05_031", aliases: ["dates", "date fruit", "dabino", "debino"], portions: [{ unitName: "piece", grams: 8 }, { unitName: "handful", grams: 40 }] },
  { ref: "05_022", aliases: ["water melon", "kankana", "bara"], portions: [{ unitName: "slice", grams: 200 }, { unitName: "cup", grams: 150 }] },
  { ref: "05_015", aliases: ["mango nigerian", "mangoro", "ogbomoso mango", "german mango"], portions: [{ unitName: "piece", grams: 200 }] },

  // Meat, fish and eggs
  { ref: "07_018", aliases: ["boiled liver", "edo eran", "cow liver"], portions: [{ unitName: "piece", grams: 40 }] },
  { ref: "07_084", aliases: ["boiled snail", "cooked snail"], portions: [{ unitName: "piece", grams: 40 }] },
  { ref: "07_117", aliases: ["guinea fowl", "awo", "zabo", "zakara"], portions: [{ unitName: "piece", grams: 100 }] },
  { ref: "07_062", aliases: ["bush meat", "bushmeat", "grasscutter", "oya", "eran igbe"], portions: [{ unitName: "piece", grams: 60 }] },
  { ref: "08_002", aliases: ["boiled eggs nigerian", "eyin sise", "kwai"], portions: [{ unitName: "egg", grams: 50 }, { unitName: "piece", grams: 50 }] },
  { ref: "08_011", aliases: ["quail egg", "quail eggs", "boiled quail egg"], portions: [{ unitName: "egg", grams: 9 }, { unitName: "piece", grams: 9 }] },
  { ref: "09_053", aliases: ["dried fish", "dry fish", "smoked fish", "eja gbigbe", "eja kika", "smoked catfish", "bonga fish", "azu kpoo", "busashen kifi"], portions: [{ unitName: "piece", grams: 40 }] },
  { ref: "16-158", aliases: ["stockfish", "stock fish", "okporoko", "oporoko", "panla gbigbe"], portions: [{ unitName: "piece", grams: 40 }] },
  { ref: "09_071", aliases: ["kote", "kote fish", "horse mackerel", "shawa fish"], portions: [{ unitName: "piece", grams: 80 }] },
  { ref: "09_037", aliases: ["sardine nigerian", "tin sardine", "titus sardine", "sardine in oil", "geisha"], portions: [{ unitName: "can", grams: 90 }, { unitName: "piece", grams: 25 }] },
  { ref: "07_025", aliases: ["corned beef nigerian", "exeter corned beef", "tin corned beef"], portions: [{ unitName: "slice", grams: 30 }] },

  // Milk
  { ref: "10_016", aliases: ["peak milk", "tin milk", "tinned milk", "liquid milk", "three crowns", "three crowns milk", "evaporated milk", "hollandia evaporated milk"], portions: [{ unitName: "tablespoon", grams: 16 }, { unitName: "can", grams: 160 }] },
  { ref: "10_002", aliases: ["powdered milk", "milk powder", "peak milk powder", "dano", "cowbell", "nido", "loya milk", "peak powdered milk"], portions: [{ unitName: "tablespoon", grams: 8 }, { unitName: "sachet", grams: 14 }] },
  { ref: "10_022", aliases: ["nono", "nunu", "fermented milk", "kindirmo"], portions: [{ unitName: "cup", grams: 250 }] },
  { ref: "10_026", aliases: ["hollandia yoghurt", "hollandia yogurt", "sweetened yoghurt", "yoghurt drink nigerian", "farm pride yoghurt"], portions: [{ unitName: "cup", grams: 200 }, { unitName: "bottle", grams: 500 }] },
  { ref: "10_028", aliases: ["wara", "warankasi", "wara cheese", "fulani cheese", "cheese curd nigerian"], portions: [{ unitName: "piece", grams: 30 }] },

  // Drinks
  { ref: "12_006", aliases: ["palm wine", "palmwine", "emu", "nkwu enu", "oguro", "up wine"], portions: [{ unitName: "cup", grams: 250 }, { unitName: "bottle", grams: 500 }] },
  { ref: "12_024", aliases: ["fanta", "sprite", "7up", "mirinda", "mineral", "minerals", "soft drink", "bigi cola", "pepsi nigerian"], portions: [{ unitName: "bottle", grams: 500 }, { unitName: "can", grams: 330 }] },
  { ref: "12_001", aliases: ["star beer", "star lager", "gulder", "trophy", "hero beer", "life beer", "33 export", "goldberg"], portions: [{ unitName: "bottle", grams: 600 }, { unitName: "can", grams: 330 }] },
  { ref: "12_025", aliases: ["soya milk", "soymilk", "soy milk nigerian", "kunun waken suya"], portions: [{ unitName: "cup", grams: 250 }, { unitName: "bottle", grams: 350 }] },
  { ref: "12_023", aliases: ["coconut water", "omi agbon"], portions: [{ unitName: "cup", grams: 240 }] },

  // Bournvita publishes no figures online; this is CoFID's unfortified malt drink powder
  { ref: "17-825", aliases: ["bournvita", "bournvita powder", "cadbury bournvita", "cocoa drink powder", "richoco", "choco milo"], portions: [{ unitName: "tablespoon", grams: 10 }, { unitName: "sachet", grams: 20 }] },

  // Seasoning
  { ref: "03_042", aliases: ["iru", "dawadawa", "daddawa", "locust beans", "locust bean", "ogiri", "okpehe", "okpei", "ogiri okpei"], portions: [{ unitName: "tablespoon", grams: 10 }] },
  { ref: "13_008", aliases: ["maggi", "knorr cube", "seasoning cube", "royco", "stock cube nigerian"], portions: [{ unitName: "cube", grams: 4 }] },
  { ref: "11_029", aliases: ["blue band", "simas", "nigerian butter", "margarine nigerian"], portions: [{ unitName: "teaspoon", grams: 5 }, { unitName: "tablespoon", grams: 14 }] },
];
