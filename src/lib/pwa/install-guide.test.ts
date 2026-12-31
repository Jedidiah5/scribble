import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { installPlace, installSteps, shouldAskToInstall } from "./install-guide";

const IOS = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)";
const ANDROID = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko)";
const place = (userAgent: string, platform = "iPhone", maxTouchPoints = 5) =>
  installPlace({ userAgent, platform, maxTouchPoints });

describe("installPlace", () => {
  const cases: [string, string, string | null][] = [
    ["Safari on iOS 26", `${IOS} Version/26.2 Mobile/15E148 Safari/604.1`, "ios-safari"],
    ["Safari on iOS 18", `${IOS} Version/18.5 Mobile/15E148 Safari/604.1`, "ios-safari-old"],
    ["Chrome on iPhone", `${IOS} CriOS/143.0 Mobile/15E148 Safari/604.1`, "ios-chrome"],
    ["Firefox on iPhone", `${IOS} FxiOS/140.0 Mobile/15E148 Safari/605.1.15`, "ios-other"],
    ["Instagram on iPhone", `${IOS} Mobile/15E148 Instagram 400.0`, "in-app"],
    ["an unnamed app on iPhone", `${IOS} Mobile/15E148`, "in-app"],
    ["Chrome on Android", `${ANDROID} Chrome/143.0.0.0 Mobile Safari/537.36`, "android-chrome"],
    ["Samsung Internet", `${ANDROID} SamsungBrowser/28.0 Chrome/130.0.0.0 Mobile Safari/537.36`, "android-samsung"],
    ["Firefox on Android", "Mozilla/5.0 (Android 15; Mobile; rv:140.0) Gecko/140.0 Firefox/140.0", "android-other"],
    ["TikTok on Android", `${ANDROID} Chrome/143.0 Mobile Safari/537.36 musical_ly_2024 BytedanceWebview`, "in-app"],
  ];
  for (const [name, userAgent, expected] of cases) {
    it(`knows ${name}`, () => assert.equal(place(userAgent), expected));
  }

  it("tells an iPad from a Mac", () => {
    const mac = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15";
    assert.equal(place(mac, "MacIntel", 5), "ios-safari");
    assert.equal(place(mac, "MacIntel", 0), null);
  });

  it("has steps for every browser", () => {
    for (const [, userAgent] of cases) {
      const found = place(userAgent);
      assert.ok(found && installSteps(found).length >= 3);
    }
  });
});

describe("shouldAskToInstall", () => {
  const now = Date.parse("2026-12-31T10:00:00Z");
  const daysAgo = (days: number) => now - days * 86_400_000;

  it("asks at first, waits a week, and gives up after three", () => {
    assert.equal(shouldAskToInstall(null, now), true);
    assert.equal(shouldAskToInstall({ closed: 1, lastClosed: daysAgo(2) }, now), false);
    assert.equal(shouldAskToInstall({ closed: 1, lastClosed: daysAgo(8) }, now), true);
    assert.equal(shouldAskToInstall({ closed: 3, lastClosed: daysAgo(90) }, now), false);
  });
});
