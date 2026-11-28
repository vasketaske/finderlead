import type { Metadata } from "next";
import { Caveat, Instrument_Serif, Inter, Outfit } from "next/font/google";
import { THEME_BOOT } from "@/lib/theme";
import "./globals.css";

const heading = Outfit({ subsets: ["latin", "latin-ext"], variable: "--font-heading", weight: ["500", "600", "700", "800"] });
const body = Inter({ subsets: ["latin", "latin-ext"], variable: "--font-body" });
const serif = Instrument_Serif({ subsets: ["latin", "latin-ext"], variable: "--font-serif", weight: "400", style: ["normal", "italic"] });
const hand = Caveat({ subsets: ["latin", "latin-ext"], variable: "--font-hand", weight: ["500", "700"] });

export const metadata: Metadata = {
  title: "FinderLead – pronađi biznise bez sajta",
  description: "Skeniraj Google Maps, pronađi lokalne biznise koji nemaju website i napravi im sajt za par sekundi.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="sr" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: THEME_BOOT }} /></head>
      <body className={`${heading.variable} ${body.variable} ${hand.variable} ${serif.variable} antialiased`}>{children}</body>
    </html>
  );
}
