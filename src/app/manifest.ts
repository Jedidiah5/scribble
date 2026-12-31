import type { MetadataRoute } from "next";

const screenshot = (page: string, label: string) => ({
  src: `/screenshots/${page}.png`,
  sizes: "1080x2160",
  type: "image/png",
  form_factor: "narrow" as const,
  label,
});

const shortcut = (name: string, url: string) => ({
  name,
  url,
  icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
});

export default function manifest(): MetadataRoute.Manifest & {
  edge_side_panel: { preferred_width: number };
} {
  return {
    // The same id browsers already worked out from start_url. Changing it would
    // make installed copies look like a different app.
    id: "/",
    name: "Scribble",
    short_name: "Scribble",
    description: "Eat. Lift. Scribble.",
    lang: "en",
    dir: "ltr",
    categories: ["health", "fitness", "food"],
    start_url: "/",
    scope: "/",
    display: "standalone",
    display_override: ["standalone", "minimal-ui"],
    orientation: "portrait",
    launch_handler: { client_mode: "navigate-existing" },
    prefer_related_applications: false,
    related_applications: [
      { platform: "webapp", url: "https://getscribble.fit/manifest.webmanifest" },
    ],
    edge_side_panel: { preferred_width: 400 },
    background_color: "#F5F5F7",
    theme_color: "#F5F5F7",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    screenshots: [
      screenshot("today", "What you have left to eat today"),
      screenshot("food", "Log food by typing, talking or scanning"),
      screenshot("train", "Pick exercises by how they look"),
    ],
    shortcuts: [
      shortcut("Log food", "/food?log=1"),
      shortcut("Start workout", "/train?start=1"),
    ],
  };
}
