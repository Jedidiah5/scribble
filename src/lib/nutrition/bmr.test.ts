import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { ageFromBirthDate, mifflinStJeor } from "./bmr";

describe("mifflinStJeor", () => {
  it("matches a known male example", () => {
    // 80 kg, 180 cm, 30y, male → 10*80 + 6.25*180 - 5*30 + 5 = 800 + 1125 - 150 + 5 = 1780
    assert.equal(
      mifflinStJeor({
        weightKg: 80,
        heightCm: 180,
        ageYears: 30,
        sex: "male",
      }),
      1780,
    );
  });

  it("matches a known female example", () => {
    // 65 kg, 165 cm, 28y, female → 650 + 1031.25 - 140 - 161 = 1380.25
    assert.equal(
      mifflinStJeor({
        weightKg: 65,
        heightCm: 165,
        ageYears: 28,
        sex: "female",
      }),
      1380.25,
    );
  });
});

describe("ageFromBirthDate", () => {
  it("computes age before birthday", () => {
    const birth = new Date("1995-06-15T00:00:00Z");
    const on = new Date("2026-03-01T00:00:00Z");
    assert.equal(ageFromBirthDate(birth, on), 30);
  });

  it("computes age on/after birthday", () => {
    const birth = new Date("1995-06-15T00:00:00Z");
    const on = new Date("2026-06-15T00:00:00Z");
    assert.equal(ageFromBirthDate(birth, on), 31);
  });
});
