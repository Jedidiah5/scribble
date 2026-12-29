import type { Metadata } from "next";
import { AmbientBackground } from "@/components/shell/AmbientBackground";
import { GlassSheen } from "@/components/shell/GlassSheen";
import { LiquidGlassFilter } from "@/components/shell/LiquidGlassFilter";
import { SerwistProvider } from "@/components/pwa/SerwistProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "Scribble",
  description: "Eat. Lift. Scribble.",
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
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport = {
  themeColor: "#C5C5CB",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover" as const,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col font-sans text-ink">
        <SerwistProvider>
          <AmbientBackground />
          <LiquidGlassFilter />
          <GlassSheen />
          <div className="app-layer flex min-h-full flex-1 flex-col">{children}</div>
        </SerwistProvider>
      </body>
    </html>
  );
}
