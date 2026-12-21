import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import ViewportHeight from "@/components/ViewportHeight";
import { MusicPlayer } from "@/components/MenuMusic";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "茶馆接龙 · Chinese Word Chain",
  description: "Chain Chinese words by character or phonetic similarity",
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
