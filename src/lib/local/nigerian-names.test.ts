import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { CATALOG_FOODS } from "./catalog-data";
import { rankLocalFoods } from "./search-rank";

/** What people type, and what must come up first. Add a line when a search lets someone down. */
export const NAMES: [typed: string, first: RegExp][] = [
  // Stews
  ["stew", /^Nigerian stew$/], ["tomato stew", /^Nigerian stew$/], ["red stew", /^Nigerian stew$/],
  ["obe ata", /^Nigerian stew$/], ["fish stew", /^Fish stew$/], ["sardine stew", /^Sardine stew$/],
  ["chicken stew", /^Chicken stew$/], ["beef stew", /^Nigerian beef stew$/], ["goat meat stew", /^Goat meat stew$/],
  ["turkey stew", /^Turkey stew$/], ["egg stew", /^Egg stew$/], ["egg sauce", /^Egg stew$/],
  ["corned beef stew", /^Corned beef sauce$/], ["ayamase", /^Ayamase$/], ["ofada stew", /^Ayamase$/],
  ["designer stew", /^Ayamase$/], ["buka stew", /^Buka stew$/], ["ata dindin", /^Ata dindin$/],
  ["garden egg stew", /^Garden egg stew$/], ["gizdodo", /^Gizdodo$/], ["titus stew", /^Fish stew$/],
  // Soups
  ["egusi", /^Egusi soup$/], ["egusi soup", /^Egusi soup$/], ["ofe egusi", /^Egusi soup$/],
  ["ogbono", /^Ogbono soup$/], ["ogbono soup", /^Ogbono soup$/], ["draw soup", /^Ogbono soup$/],
  ["okra soup", /^Okra soup$/], ["okro soup", /^Okra soup$/], ["okro", /^Okra soup$/],
  ["seafood okro", /^Seafood okra soup$/], ["ewedu", /^Ewedu$/], ["gbegiri", /^Gbegiri$/],
  ["abula", /^Abula$/], ["efo riro", /^Efo riro$/], ["efo", /^Efo riro/], ["efo elegusi", /^Efo elegusi$/],
  ["bitterleaf soup", /^Bitterleaf soup$/], ["bitter leaf soup", /^Bitterleaf soup$/], ["ofe onugbu", /^Bitterleaf soup$/],
  ["oha soup", /^Oha soup$/], ["ora soup", /^Oha soup$/], ["nsala", /^Nsala soup$/], ["white soup", /^Nsala soup$/],
  ["afang", /^Afang soup$/], ["afang soup", /^Afang soup$/], ["okazi soup", /^Afang soup$/],
  ["edikaikong", /^Edikang ikong$/], ["edikang ikong", /^Edikang ikong$/], ["vegetable soup", /^Nigerian vegetable soup$/],
  ["banga", /^Banga soup$/], ["banga soup", /^Banga soup$/], ["ofe akwu", /^Banga soup$/],
  ["ofe owerri", /^Ofe owerri$/], ["black soup", /^Black soup$/], ["groundnut soup", /^Groundnut soup$/],
  ["atama soup", /^Atama soup$/], ["miyan kuka", /^Miyan kuka$/], ["miyan taushe", /^Miyan taushe$/],
  ["miyan kubewa", /^Miyan kubewa$/], ["fisherman soup", /^Fisherman soup$/], ["native soup", /^Fisherman soup$/],
  ["pepper soup", /pepper soup$/], ["peppersoup", /pepper soup$/], ["goat meat pepper soup", /^Goat meat pepper soup$/],
  ["catfish pepper soup", /^Catfish pepper soup$/], ["point and kill", /^Catfish pepper soup$/],
  ["chicken pepper soup", /^Chicken pepper soup$/], ["ukodo", /^Ukodo$/],
  ["soup", /^Egusi soup$/],
  // Kogi
  ["apapa", /^Apapa$/], ["epeza", /^Epeza$/], ["ogidigbo", /^Ogidigbo$/], ["ijobu", /^Eko$/],
  // Swallows
  ["amala", /^Amala$/], ["eba", /^Eba$/], ["garri", /gari/], ["pounded yam", /^Yam, tuber.*boiled/],
  ["iyan", /^Yam, tuber.*boiled/], ["fufu", /^Fufu$/], ["akpu", /^Fufu$/], ["semo", /^Semo$/], ["semovita", /^Semo$/],
  ["wheat swallow", /^Wheat swallow$/], ["plantain swallow", /^Plantain amala$/], ["oat swallow", /^Oat swallow$/],
  ["tuwo", /^Tuwo shinkafa$/], ["tuwo shinkafa", /^Tuwo shinkafa$/], ["tuwo masara", /^Tuwo masara$/],
  ["starch", /^Starch swallow$/], ["lafun", /^Amala lafun$/], ["soaked garri", /^Soaked garri$/], ["garri and groundnut", /^Soaked garri$/],
  // Rice and pasta
  ["jollof", /^Jollof rice$/], ["jollof rice", /^Jollof rice$/], ["party jollof", /^Jollof rice$/],
  ["fried rice", /^Fried rice$/], ["white rice", /^Rice, white, boiled/], ["rice", /^Rice, white, boiled/],
  ["rice and stew", /^Rice and stew$/], ["ofada rice", /^Rice, red native, milled, boiled/], ["coconut rice", /^Coconut rice$/],
  ["native rice", /^Native jollof rice$/], ["concoction rice", /^Native jollof rice$/], ["rice and beans", /^Rice and beans$/],
  ["jollof spaghetti", /^Jollof spaghetti$/], ["spaghetti jollof", /^Jollof spaghetti$/], ["spaghetti and stew", /^Spaghetti and stew$/],
  ["masa", /^Masa$/], ["waina", /^Masa$/],
  // Yam, plantain, tubers
  ["yam", /^Boiled yam$/], ["boiled yam", /^Boiled yam$/], ["fried yam", /^Fried yam$/], ["dundun", /^Fried yam$/],
  ["yam porridge", /^Yam porridge$/], ["asaro", /^Yam porridge$/], ["yam pottage", /^Yam porridge$/], ["yam and egg", /^Yam and egg$/],
  ["roasted yam", /^Roasted yam$/], ["ojojo", /^Ojojo$/], ["ikokore", /^Ikokore$/],
  ["boli", /^Boli$/], ["bole", /^Boli$/], ["roasted plantain", /^Boli$/], ["dodo", /^Dodo$/], ["fried plantain", /^Dodo$/],
  ["plantain", /^Dodo$/], ["boiled plantain", /^Plantain, ripe.*boiled/], ["plantain and egg", /^Plantain and egg$/],
  ["plantain porridge", /^Plantain porridge$/], ["plantain chips", /^Plantain chips$/], ["cocoyam", /^Cocoyam, tuber.*boiled/],
  // Beans
  ["beans", /^Cowpea|^Beans porridge$/], ["ewa", /^Cowpea|^Beans porridge$/], ["beans porridge", /^Beans porridge$/],
  ["ewa riro", /^Beans porridge$/], ["porridge beans", /^Beans porridge$/], ["ewa agoyin", /^Ewa agoyin$/],
  ["beans and plantain", /^Beans and plantain$/], ["moi moi", /^Moi moi$/], ["moin moin", /^Moi moi$/],
  ["akara", /^Akara$/], ["kosai", /^Akara$/], ["akara and pap", /^Akara and pap$/], ["adalu", /^Adalu$/],
  ["okpa", /^Okpa$/], ["ekuru", /^Ekuru$/], ["danwake", /^Danwake$/], ["fio fio", /^Fio fio$/],
  // Pap, corn, breakfast
  ["pap", /^Pap$/], ["akamu", /^Pap$/], ["ogi", /^Pap$/], ["koko", /^Pap$/], ["hausa koko", /hausa koko/],
  ["pap and milk", /^Pap with milk and sugar$/], ["custard", /^Custard$/], ["eko", /^Eko$/], ["agidi", /^Eko$/],
  ["agidi jollof", /^Agidi jollof$/], ["corn", /^Boiled corn$/], ["roasted corn", /^Roasted corn$/], ["boiled corn", /^Boiled corn$/],
  ["golden morn", /^Golden Morn/], ["bread and egg", /^Bread and egg$/], ["agege bread", /^Bread/], ["bread and beans", /^Bread and beans$/],
  ["cornflakes with milk", /^Cornflakes with milk/], ["bread and tea", /^Bread and tea$/], ["fura", /^Fura da nono$/],
  // Noodles
  ["indomie", /^Indomie \(cooked\)$/], ["indomie noodles", /^Indomie \(cooked\)$/], ["indomie and egg", /^Indomie and egg$/],
  ["fried indomie", /^Indomie stir fry$/], ["indomie jollof", /^Indomie stir fry$/],
  // Meat, fish, eggs
  ["suya", /^Suya$/], ["kilishi", /^Kilishi$/], ["asun", /^Asun$/], ["nkwobi", /^Nkwobi$/], ["isi ewu", /^Nkwobi$/],
  ["ponmo", /^Ponmo/], ["kpomo", /^Ponmo/], ["shaki", /^Boiled shaki$/], ["gizzard", /gizzard$/], ["snail", /snail$/i],
  ["goat meat", /^Fried goat meat$/], ["peppered chicken", /^Nigerian fried chicken$/], ["fried fish", /^Fried fish$/],
  ["titus", /^Fried fish$/], ["croaker", /^Fried fish$/], ["catfish", /^Barbecue catfish$|^Catfish/], ["stockfish", /^White fish, dried/],
  ["okporoko", /^White fish, dried/], ["dry fish", /^Fish, whole, dried/], ["crayfish", /crayfish/i], ["dambu nama", /^Dambu nama$/],
  ["fried egg", /fried/i], ["boiled egg", /boiled/i], ["sardine", /^Sardine/], ["corned beef", /corned beef/i],
  // Snacks
  ["puff puff", /^Puff puff$/], ["puff-puff", /^Puff puff$/], ["buns", /^Nigerian buns$/], ["chin chin", /^Chin chin$/],
  ["chinchin", /^Chin chin$/], ["meat pie", /^Nigerian meat pie$/], ["egg roll", /^Egg roll$/], ["gala", /^Sausage roll/],
  ["sausage roll", /^Sausage roll/], ["scotch egg", /^Scotch egg/], ["shawarma", /^Chicken shawarma$/], ["kuli kuli", /^Kuli kuli$/],
  ["kokoro", /^Kokoro$/], ["donkwa", /^Donkwa$/], ["abacha", /^Abacha$/], ["african salad", /^Abacha$/], ["wara", /^Cheese, fresh curd/],
  ["awara", /^Awara/], ["groundnut", /^Groundnut, shelled/], ["epa", /^Groundnut, shelled/], ["tiger nut", /^Tiger nut, tuber/],
  ["coconut", /^Coconut/], ["guguru", /^Popcorn/], ["garden egg", /eggplant/], ["agbalumo", /star apple/], ["udara", /star apple/],
  ["pawpaw", /^Papaya/], ["soursop", /^Soursop/], ["dabino", /^Date/], ["bitter kola", /^Bitter cola/],
  // Drinks and packets
  ["zobo", /^Zobo$/], ["kunu", /^Kunu$/], ["palm wine", /^Palm wine/], ["malt", /^Malt drink$/], ["supermalt", /^Malt drink$/],
  ["maltina", /^Malt drink$/], ["tiger nut milk", /^Tiger nut milk$/], ["chapman", /^Chapman$/], ["fanta", /^Carbonated drink/],
  ["milo", /^Milo powder$/], ["bournvita", /malted/], ["peak milk", /evaporated/], ["soya milk", /^Soybean milk/],
  ["star beer", /^Beer/], ["nono", /fermented/], ["maggi", /^Cube/], ["iru", /^African locust bean/],
  // The way people spell things
  ["jellof rice", /^Jollof rice$/], ["jolof", /^Jollof rice$/], ["eguisi soup", /^Egusi soup$/], ["ogbonno soup", /^Ogbono soup$/],
  ["moimoi", /^Moi moi$/], ["indomine", /^Indomie/], ["edikan ikong", /^Edikang ikong$/], ["bitterlef soup", /^Bitterleaf soup$/],
  ["shawama", /^Chicken shawarma$/], ["plantin", /^Dodo$/],
];

/** Everyday UK searches that must not be pushed aside. */
const UK: [string, RegExp][] = [
  ["baked beans", /^Baked beans/], ["chicken curry", /^Curry, chicken/], ["porridge", /^Porridge/], ["toast", /toasted|toasting/],
  ["banana", /^Banana/], ["cheddar", /[Cc]heddar/], ["lasagne", /^Lasagne/], ["chips", /chips/i], ["weetabix", /Weetabix/],
  ["digestive", /digestive/i], ["salmon", /^Salmon/], ["mashed potato", /mashed/], ["crumpet", /^Crumpets/], ["sausages", /^Sausages/],
];

const first = (typed: string) => rankLocalFoods(CATALOG_FOODS, typed)[0]?.name ?? "nothing";

describe("Nigerian food names", () => {
  for (const [typed, want] of NAMES) {
    it(typed, () => assert.match(first(typed), want));
  }

  it("shows more Nigerian stews before the others", () => {
    const top = rankLocalFoods(CATALOG_FOODS, "stew").slice(0, 6);
    assert.ok(top.every((food) => food.source === "recipe"), top.map((f) => f.name).join(", "));
  });

  it("gives a cooked swallow, not the dry flour", () => {
    for (const name of ["amala", "fufu", "semo", "eba", "tuwo"]) {
      const kcal = rankLocalFoods(CATALOG_FOODS, name)[0]!.kcal_per_100g;
      assert.ok(kcal > 60 && kcal < 130, `${name} ${kcal}`);
    }
  });
});

describe("everyday UK names", () => {
  for (const [typed, want] of UK) {
    it(typed, () => assert.match(first(typed), want));
  }
});
