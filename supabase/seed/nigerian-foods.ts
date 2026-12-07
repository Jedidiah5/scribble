/**
 * Nigerian staple / snack aliases mapped onto WAFCT 2019 source_refs.
 * Nutrient values stay on the imported WAFCT rows — nothing is invented here.
 *
 * TODO (no WAFCT 2019 lab entry found — do not fabricate macros):
 * - ogbono / Irvingia gabonensis seeds
 * - suya as a finished spiced grill (use lean grilled beef + spice later)
 * - puff-puff, chin chin, meat pie (packaged/bakery — wait for OFF or recipe)
 * - semolina / semo flour (use CoFID or recipe once sourced)
 * - ofada rice as a distinct cultivar (aliased to brown rice as closest lab match)
 */

export type NigerianAliasSeed = {
  /** WAFCT food code already imported by scripts/import-wafct.ts */
  wafctRef: string;
  aliases: string[];
};

export const NIGERIAN_ALIAS_SEEDS: NigerianAliasSeed[] = [
  // Swallows / staples
  {
    wafctRef: "02_039",
    aliases: ["garri", "gari", "white garri", "cassava garri"],
  },
  {
    wafctRef: "02_038",
    aliases: ["lafun", "elubo", "alibo", "cassava flour fermented"],
  },
  {
    wafctRef: "02_036",
    aliases: ["amala", "yam flour", "elubo isu"],
  },
  {
    wafctRef: "02_035",
    aliases: ["iyan", "pounded yam", "poundo", "boiled yam nigeria"],
  },
  {
    wafctRef: "02_040",
    aliases: ["fufu", "dry fufu", "cassava fufu"],
  },
  {
    wafctRef: "02_041",
    aliases: ["wet fufu", "fufu paste"],
  },

  // Plantain / dodo
  {
    wafctRef: "02_084",
    aliases: ["dodo", "fried plantain", "plantain chips fried"],
  },
  {
    wafctRef: "02_042",
    aliases: ["ripe plantain", "plantain"],
  },

  // Rice
  {
    wafctRef: "01_038",
    aliases: ["white rice", "boiled rice", "rice"],
  },
  {
    wafctRef: "01_037",
    aliases: ["raw white rice", "uncooked rice"],
  },
  {
    wafctRef: "01_035",
    // TODO: replace with true ofada analysis when available
    aliases: ["ofada", "ofada rice", "brown rice", "local rice"],
  },

  // Beans / cowpea
  {
    wafctRef: "03_004",
    aliases: ["beans", "dry beans", "cowpea", "black eye beans", "ewa"],
  },
  {
    wafctRef: "03_007",
    aliases: ["boiled beans", "cooked beans", "ewa tutu"],
  },

  // Seeds / soup bases
  {
    wafctRef: "06_013",
    aliases: ["egusi", "egusi seed", "melon seed", "egusi melon"],
  },
  {
    wafctRef: "04_017",
    aliases: ["okra", "okro", "lady finger"],
  },
  {
    wafctRef: "04_077",
    aliases: ["dried okra", "okra powder", "djoumblé"],
  },

  // Greens (efo stand-ins)
  {
    wafctRef: "04_057",
    aliases: ["spinach", "efo", "green leaf"],
  },
  {
    wafctRef: "04_053",
    aliases: ["ugu", "ugwu", "pumpkin leaf", "pumpkin leaves"],
  },

  // Oils
  {
    wafctRef: "11_004",
    aliases: ["palm oil", "red palm oil", "oil palm"],
  },
  {
    wafctRef: "11_003",
    aliases: ["groundnut oil", "peanut oil", "vegetable oil groundnut"],
  },

  // Proteins / flavour
  {
    wafctRef: "09_057",
    aliases: ["crayfish", "dried crayfish", "dried shrimp"],
  },
  {
    wafctRef: "07_011",
    aliases: ["suya beef", "grilled beef", "lean beef grilled"],
  },
  {
    wafctRef: "07_035",
    aliases: ["grilled chicken", "chicken breast grilled"],
  },

  // Packaged
  {
    wafctRef: "01_077",
    aliases: ["indomie", "instant noodles", "noodles dry"],
  },
  {
    wafctRef: "01_103",
    aliases: ["indomie cooked", "boiled indomie", "instant noodles cooked"],
  },

  // Sauce building blocks
  {
    wafctRef: "04_066",
    aliases: ["tomato paste", "tin tomatoes paste"],
  },
  {
    wafctRef: "04_021",
    aliases: ["tomato", "fresh tomato"],
  },
  {
    wafctRef: "04_018",
    aliases: ["onion", "fresh onion"],
  },
  {
    wafctRef: "04_046",
    aliases: ["pepper", "chilli", "ata", "fresh chilli"],
  },
];
