/// <reference lib="esnext" />
/// <reference lib="webworker" />
import type { PrecacheEntry, SerwistGlobalConfig } from "serwist";
import { CacheFirst, ExpirationPlugin, Serwist } from "serwist";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

// App-shell precaching only — no runtime/API caching yet (M1).
const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: [
    {
      matcher: ({ url }) =>
        url.hostname === "cdn.jsdelivr.net" &&
        url.pathname.includes("talktofit-3d-exercises"),
      handler: new CacheFirst({
        cacheName: "talktofit-demos",
        plugins: [
          new ExpirationPlugin({
            maxEntries: 400,
            maxAgeSeconds: 60 * 60 * 24 * 30,
          }),
        ],
      }),
    },
    {
      matcher: ({ url }) => url.pathname.startsWith("/exercise-demos/"),
      handler: new CacheFirst({
        cacheName: "exercise-demo-posters",
        plugins: [
          new ExpirationPlugin({
            maxEntries: 200,
            maxAgeSeconds: 60 * 60 * 24 * 365,
          }),
        ],
      }),
    },
    {
      matcher: ({ url }) =>
        url.pathname === "/models/muscle-map.glb" ||
        url.pathname === "/models/muscle-map-male.glb",
      handler: new CacheFirst({
        cacheName: "muscle-map",
        plugins: [
          new ExpirationPlugin({
            maxEntries: 2,
            maxAgeSeconds: 60 * 60 * 24 * 365,
          }),
        ],
      }),
    },
  ],
  fallbacks: {
    entries: [
      {
        url: "/today",
        matcher({ request }) {
          return request.destination === "document";
        },
      },
    ],
  },
});

serwist.addEventListeners();
