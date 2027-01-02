import type { Metadata } from "next";
import { VisitCounter } from "@/components/analytics/VisitCounter";
import { SerwistProvider } from "@/components/pwa/SerwistProvider";
import { launchImages } from "@/lib/pwa/launch-screens";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://getscribble.fit"),
  title: "Scribble",
  description: "Eat. Lift. Scribble. Track your food and your gym in one free app.",
  openGraph: {
    type: "website",
    siteName: "Scribble",
    title: "Scribble: food and gym in one free app",
    description:
      "Log Nigerian and UK food, get a workout plan, and see how to do every move.",
  },
  twitter: { card: "summary_large_image" },
  applicationName: "Scribble",
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      {
        url: "/icons/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Scribble",
    startupImage: launchImages,
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport = {
  themeColor: "#F5F5F7",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover" as const,
};

/** Starts the service worker without waiting for React, and lets store checkers
 *  that only read the HTML find it. The provider below reuses it. */
const START_WORKER = `if("serviceWorker"in navigator)addEventListener("load",function(){navigator.serviceWorker.register("/sw.js",{scope:"/",type:"module"}).catch(function(){})})`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col font-sans text-ink">
        {process.env.NODE_ENV === "production" ? (
          <script dangerouslySetInnerHTML={{ __html: START_WORKER }} />
        ) : null}
        <SerwistProvider>
          <div className="flex min-h-full flex-1 flex-col">{children}</div>
        </SerwistProvider>
        <VisitCounter />
      </body>
    </html>
  );
}
