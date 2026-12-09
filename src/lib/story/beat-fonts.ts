import {
  Anton,
  Caveat,
  Cormorant_Garamond,
  Courier_Prime,
  Fraunces,
  Newsreader,
} from "next/font/google";
import type { BeatFont } from "./types";

/**
 * The author's beat font (DESIGN-SYSTEM.md → Type → Beat fonts). IBM Plex
 * Sans is the default and is loaded in the root layout. The six alternates
 * are not preloaded, so a page only downloads the one its story uses.
 */

const newsreader = Newsreader({
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-newsreader",
});

const cormorant = Cormorant_Garamond({
  weight: ["500"],
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-cormorant",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-fraunces",
});

const courier = Courier_Prime({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-courier-prime",
});

const anton = Anton({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-anton",
});

const caveat = Caveat({
  weight: ["500"],
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-caveat",
});

interface BeatFontStyle {
  /** Shown in the beat font picker. */
  label: string;
  /** Loads the font's CSS variable. Put it on the story's root element. */
  variable: string;
  /** The family only (Tailwind `font-*`), for Scroll's essay sizes. */
  family: string;
  /** Type style utility for phone (from globals.css). */
  className: string;
  /** Desktop (`md:`) type style, if it differs from the phone one. */
  wideClassName: string;
  /** Anton and Caveat only suit short beats; warn the author on long ones. */
  shortBeatsOnly: boolean;
  /** Shown under the font's name in the picker (DESIGN-SYSTEM.md → Type). */
  bestFor: string;
}

/** Beats longer than this get a warning with a short-beats-only font. */
export const SHORT_BEAT_MAX_CHARS = 60;

export const BEAT_FONTS: Record<BeatFont, BeatFontStyle> = {
  "plex-sans": {
    family: "font-beat",
    label: "IBM Plex Sans",
    variable: "",
    className: "type-beat",
    wideClassName: "md:type-beat-wide",
    shortBeatsOnly: false,
    bestFor: "Any piece; most legible over busy photos",
  },
  newsreader: {
    family: "font-beat-newsreader",
    label: "Newsreader",
    variable: newsreader.variable,
    className: "type-option-newsreader",
    wideClassName: "",
    shortBeatsOnly: false,
    bestFor: "Traditional essays in Scroll",
  },
  cormorant: {
    family: "font-beat-cormorant",
    label: "Cormorant Garamond",
    variable: cormorant.variable,
    className: "type-option-cormorant",
    wideClassName: "",
    shortBeatsOnly: false,
    bestFor: "Poems and quiet, lyrical pieces",
  },
  fraunces: {
    family: "font-beat-fraunces",
    label: "Fraunces",
    variable: fraunces.variable,
    className: "type-option-fraunces",
    wideClassName: "",
    shortBeatsOnly: false,
    bestFor: "Nostalgic, personal stories",
  },
  courier: {
    family: "font-beat-courier",
    label: "Courier Prime",
    variable: courier.variable,
    className: "type-option-courier",
    wideClassName: "",
    shortBeatsOnly: false,
    bestFor: "Typer pace; letters, journals, raw drafts",
  },
  anton: {
    family: "font-beat-anton",
    label: "Anton",
    variable: anton.variable,
    className: "type-option-anton",
    wideClassName: "",
    shortBeatsOnly: true,
    bestFor: "Short, punchy lines in Slide only",
  },
  caveat: {
    family: "font-beat-caveat",
    label: "Caveat",
    variable: caveat.variable,
    className: "type-option-caveat",
    wideClassName: "",
    shortBeatsOnly: true,
    bestFor: "Notes and letters, very short lines",
  },
};
