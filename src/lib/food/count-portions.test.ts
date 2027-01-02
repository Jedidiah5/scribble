import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  countFromLabel,
  countLabel,
  packPortion,
  packPortions,
  typicalPortion,
} from "./count-portions";

describe("typicalPortion", () => {
  const cases: [name: string, unit: string | null][] = [
    ["Toastie Thick Sliced White Bread", "slice"],
    ["Bread, white, average", "slice"],
    ["Warburtons Crumpets", "crumpet"],
    ["Milk Chocolate Digestives", "biscuit"],
    ["Choc Chip Cookies", "cookie"],
    ["Ginger Nut Biscuits", "biscuit"],
    ["Cookies & Cream Protein Bar", "bar"],
    ["Granulated Sugar", "teaspoon"],
    ["Coca-Cola Diet Coke", "can"],
    ["Banana Bread", "slice"],
    ["Sausage Rolls", "sausage roll"],
    ["Peanut Butter Smooth", "tablespoon"],
    ["Large Free Range Eggs", "egg"],
    ["Rice, egg fried, takeaway", null],
    ["Egg Fried Rice", null],
    ["Strong White Bread Flour", null],
    ["Cookie Dough", null],
    ["Chicken breast", null],
    ["Egusi soup", null],
    ["Jollof rice", null],
  ];
  for (const [name, unit] of cases) {
    it(`counts ${name} by ${unit ?? "grams"}`, () => {
      assert.equal(typicalPortion(name)?.unit ?? null, unit);
    });
  }
});

describe("packPortion", () => {
  const cases: [text: string, grams: number | null, unit: string, each: number][] = [
    ["2 slices (80 g)", 80, "slice", 40],
    ["1 biscuit (14.5g)", 14.5, "biscuit", 14.5],
    ["30 g (2 biscuits)", 30, "biscuit", 15],
    ["1 crumpet 55g", null, "crumpet", 55],
    ["3 chocolate chip cookies (34g)", 34, "cookie", 11.3],
    ["1 can (330ml)", 330, "can", 330],
    ["1 can 33cl", null, "can", 330],
    ["1/2 pizza (200 g)", 200, "slice", 0],
    ["1 bar", 45, "bar", 45],
    ["1 rice cake (9 g)", 9, "rice cake", 9],
  ];
  for (const [text, grams, unit, each] of cases) {
    it(`reads "${text}"`, () => {
      const got = packPortion(text, grams);
      if (each === 0) assert.equal(got, null);
      else assert.deepEqual(got, { unit, grams: each, from: "pack" });
    });
  }

  it("ignores packs that only give a weight", () => {
    for (const text of ["30g", "100 ml", "1 portion (30 g)", "", "per serving"]) {
      assert.equal(packPortion(text, 30), null, text);
    }
  });
});

describe("packPortions", () => {
  const units = (pack: Parameters<typeof packPortions>[0]) =>
    packPortions(pack).map((p) => `${p.unit} ${p.grams}`);

  it("gives one biscuit and the whole pack", () => {
    assert.deepEqual(
      units({ name: "Digestives", servingSize: "1 biscuit (15 g)", servingGrams: 15, packGrams: 400 }),
      ["biscuit 15", "pack 400"],
    );
  });

  it("uses the printed size of a can, bottle or bar", () => {
    assert.deepEqual(units({ name: "Diet Coke", packGrams: 330 }), ["can 330"]);
    assert.deepEqual(units({ name: "Pepsi Max", packGrams: 500 }), ["bottle 500"]);
    assert.deepEqual(units({ name: "Ready Salted Crisps", packGrams: 32.5 }), ["bag 32.5"]);
  });

  it("counts by the kind of product when the name does not say", () => {
    const cookies = ["en:snacks", "en:biscuits-and-cakes", "en:biscuits", "en:chocolate-chip-cookies"];
    assert.deepEqual(units({ name: "Triple Treat", categories: cookies, packGrams: 200 }), ["cookie 20", "pack 200"]);
    assert.deepEqual(
      units({ name: "Triple Treat", categories: cookies, servingSize: "2 cookies (22 g)", packGrams: 200 }),
      ["cookie 11", "pack 200"],
    );
    assert.deepEqual(units({ name: "Plain Thing", categories: ["en:biscuits-and-cakes"] }), []);
  });

  it("leaves big packs out", () => {
    assert.deepEqual(units({ name: "Basmati Rice", packGrams: 5000 }), []);
  });
});

describe("labels", () => {
  it("writes and reads back a count", () => {
    assert.equal(countLabel(1, "slice"), "1 slice");
    assert.equal(countLabel(0.5, "slice"), "0.5 slice");
    assert.equal(countLabel(3, "biscuit"), "3 biscuits");
    assert.equal(countFromLabel("2 slices", "slice"), 2);
    assert.equal(countFromLabel("2 × slice", "slice"), 2);
    assert.equal(countFromLabel("1.5 wraps · oil:light", "wrap"), 1.5);
    assert.equal(countFromLabel("grams", "slice"), null);
    assert.equal(countFromLabel("80 g", "slice"), null);
  });
});
