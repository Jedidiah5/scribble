import { serwist } from "@serwist/next/config";

export default serwist({
  swSrc: "src/app/sw.ts",
  swDest: "public/sw.js",
  // App routes are already in the Next precache manifest. Adding them again
  // makes Serwist throw on duplicate URLs and the service worker never registers.
  additionalPrecacheEntries: [],
  // Cached the first time they are shown (see sw.ts), so installing the app
  // does not download both sexes of every picture and model, or the scanner.
  globIgnores: [
    "public/exercise-demos/**",
    "public/models/**",
    "public/screenshots/**",
    ".next/static/media/*.wasm",
  ],
});
