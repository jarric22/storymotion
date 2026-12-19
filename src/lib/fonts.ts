import {
  Gloock,
  IBM_Plex_Mono,
  IBM_Plex_Sans,
  Space_Grotesk,
} from "next/font/google";

/**
 * The four families every screen uses (DESIGN-SYSTEM.md → Type). Loaded in
 * the root layout; globals.css maps their CSS variables to the theme's
 * `font-display`, `font-ui`, `font-beat`, `font-script` and `font-mono`.
 * Beat-font alternates live in src/lib/story/beat-fonts.ts.
 */

const gloock = Gloock({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
  variable: "--font-gloock",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-space-grotesk",
});

const plexSans = IBM_Plex_Sans({
  // 700 and italic: beats in Plex Sans can be bold or italic.
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-plex-sans",
});

const plexMono = IBM_Plex_Mono({
  weight: ["400", "500"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-plex-mono",
});

/** Put on <html> so the theme's font variables resolve everywhere. */
export const fontVariables = [gloock, spaceGrotesk, plexSans, plexMono]
  .map((f) => f.variable)
  .join(" ");
