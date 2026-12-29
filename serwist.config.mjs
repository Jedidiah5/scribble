import { serwist } from "@serwist/next/config";

export default serwist({
  swSrc: "src/app/sw.ts",
  swDest: "public/sw.js",
  // App routes are already in the Next precache manifest. Adding them again
  // makes Serwist throw on duplicate URLs and the service worker never registers.
  additionalPrecacheEntries: [],
});
