/**
 * Draws the picture iPhones show while Scribble starts. It matches Splash.tsx,
 * so the two look like one screen. Run it again when Splash changes.
 *
 *   npx tsx scripts/build-launch-screens.mjs
 *
 * Needs Playwright with Chromium (npm i -g playwright), like the exercise stills.
 */
import { execSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

import { LAUNCH_SCREENS, launchFile } from "../src/lib/pwa/launch-screens";

const { chromium } = createRequire(join(execSync("npm root -g").toString().trim(), "x.js"))("playwright");
const ball = readFileSync("public/scribby.svg", "utf8");
mkdirSync("public/launch", { recursive: true });

const browser = await chromium.launch();
for (const [width, height, ratio] of LAUNCH_SCREENS) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: ratio });
  await page.setContent(`<style>
    body{margin:0;height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#f5f5f7;color:#0b0b0c;font-family:-apple-system,"SF Pro Display",Inter,sans-serif}
    svg{width:156px;height:156px}p{margin:20px 0 0;font-size:38px;font-weight:700;line-height:1;letter-spacing:-.05em}
  </style>${ball}<p>Scribble</p>`);
  await page.screenshot({ path: join("public", launchFile(width, height, ratio)) });
  await page.close();
}
await browser.close();
