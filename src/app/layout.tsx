import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import ViewportHeight from "@/components/ViewportHeight";
import { MusicPlayer } from "@/components/MenuMusic";
import { GAME_NAME, GAME_TAGLINE, GAME_DESCRIPTION } from "@/lib/brand";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: `${GAME_NAME} · ${GAME_TAGLINE}`,
  description: GAME_DESCRIPTION,
  applicationName: GAME_NAME,
  openGraph: { title: `${GAME_NAME} · ${GAME_TAGLINE}`, description: GAME_DESCRIPTION, siteName: GAME_NAME, type: "website" },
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
