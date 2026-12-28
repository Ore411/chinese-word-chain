import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import ViewportHeight from "@/components/ViewportHeight";
import { MusicPlayer } from "@/components/MenuMusic";
import { GAME_NAME, GAME_TAGLINE, GAME_DESCRIPTION } from "@/lib/brand";
import { SITE_ORIGIN } from "@/lib/site";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// No canonical address and no og:url here: every page would inherit them, and a shared room link would lead to the main menu. The main menu names its own (page.tsx).
export const metadata: Metadata = {
  ...(SITE_ORIGIN && { metadataBase: new URL(SITE_ORIGIN) }),   // makes the address of the preview picture (opengraph-image.png) absolute
  title: `${GAME_NAME} · ${GAME_TAGLINE}`,
  description: GAME_DESCRIPTION,
  applicationName: GAME_NAME,
  openGraph: { title: `${GAME_NAME} · ${GAME_TAGLINE}`, description: GAME_DESCRIPTION, siteName: GAME_NAME, type: "website" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#0f172b",
  colorScheme: "dark",
  viewportFit: "cover", // use the whole iPhone screen; safe areas are padded in CSS
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}<ViewportHeight /><MusicPlayer /></body>
    </html>
  );
}
