import type { Metadata, Viewport } from "next";
import { Archivo, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import { siteUrl } from "@/lib/utils";
import { Analytics } from "@/components/analytics";
import { Analytics as VercelAnalytics } from "@vercel/analytics/next";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo", display: "swap" });
const plex = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-plex", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "Ghostphergear — Forge your shadows", template: "%s — Ghostphergear" },
  description:
    "Ghostphergear is a Malaysian gym and streetwear label. Original sigil artwork, built for heavy sessions. Shipping from Malaysia worldwide.",
  openGraph: {
    type: "website",
    siteName: "Ghostphergear",
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "Ghostphergear" }],
  },
  twitter: { card: "summary_large_image" },
  icons: { icon: "/icon.png", apple: "/apple-icon.png" },
};

export const viewport: Viewport = { themeColor: "#0a0a0a", colorScheme: "dark" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: browser extensions (Grammarly, dark-mode tools…) add
    // attributes to <html>/<body> before React loads. This only ignores attribute
    // differences on these two tags, not on the rest of the page.
    <html lang="en" className={`${archivo.variable} ${plex.variable}`} suppressHydrationWarning>
      <body suppressHydrationWarning>
        {children}
        <Analytics />
        {/* Vercel Web Analytics: anonymous visit counts, no cookies */}
        <VercelAnalytics />
      </body>
    </html>
  );
}
