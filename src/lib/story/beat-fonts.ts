import {
  Cormorant_Garamond,
  Courier_Prime,
  Josefin_Sans,
  Klee_One,
  Lora,
  Newsreader,
  Playfair_Display,
  Playpen_Sans,
} from "next/font/google";
import type { BeatFont } from "./types";

/**
 * The author's beat font (DESIGN-SYSTEM.md → Type → Beat fonts): serif,
 * then sans, then handwritten. Newsreader is a new story's default, and
 * preloaded on the pages that show stories. IBM
 * Plex Sans is loaded in the root layout (it's also the app's); Helvetica
 * is the device's own (Arial where there's none). The rest are not
 * preloaded, so a page only downloads the one its story uses.
 */

// Preloaded: the default, so most stories' first lines are already in it.
const newsreader = Newsreader({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-newsreader",
});

const lora = Lora({
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-lora",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-playfair",
});

const cormorant = Cormorant_Garamond({
  weight: ["500"],
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-cormorant",
});

const courier = Courier_Prime({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-courier-prime",
});

const josefin = Josefin_Sans({
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-josefin-sans",
});

const playpen = Playpen_Sans({
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-playpen-sans",
});

const klee = Klee_One({
  weight: "600",
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-klee-one",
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
  /** Desktop (`desktop:`) type style, if it differs from the phone one. */
  wideClassName: string;
  /** Suits short beats only: the editor warns on long ones (none today). */
  shortBeatsOnly: boolean;
}

/** Beats longer than this get a warning with a short-beats-only font. */
export const SHORT_BEAT_MAX_CHARS = 60;

export const BEAT_FONTS: Record<BeatFont, BeatFontStyle> = {
  // Serif
  newsreader: {
    family: "font-beat-newsreader",
    label: "Newsreader",
    variable: newsreader.variable,
    className: "type-option-newsreader",
    wideClassName: "",
    shortBeatsOnly: false,
  },
  lora: {
    family: "font-beat-lora",
    label: "Lora",
    variable: lora.variable,
    className: "type-option-lora",
    wideClassName: "",
    shortBeatsOnly: false,
  },
  playfair: {
    family: "font-beat-playfair",
    label: "Playfair Display",
    variable: playfair.variable,
    className: "type-option-playfair",
    wideClassName: "",
    shortBeatsOnly: false,
  },
  cormorant: {
    family: "font-beat-cormorant",
    label: "Cormorant Garamond",
    variable: cormorant.variable,
    className: "type-option-cormorant",
    wideClassName: "",
    shortBeatsOnly: false,
  },
  courier: {
    family: "font-beat-courier",
    label: "Courier Prime",
    variable: courier.variable,
    className: "type-option-courier",
    wideClassName: "",
    shortBeatsOnly: false,
  },
  // Sans
  "plex-sans": {
    family: "font-beat",
    label: "IBM Plex Sans",
    variable: "",
    className: "type-beat",
    wideClassName: "desktop:type-beat-wide",
    shortBeatsOnly: false,
  },
  "josefin-sans": {
    family: "font-beat-josefin",
    label: "Josefin Sans",
    variable: josefin.variable,
    className: "type-option-josefin",
    wideClassName: "",
    shortBeatsOnly: false,
  },
  helvetica: {
    family: "font-beat-helvetica",
    label: "Helvetica",
    variable: "",
    className: "type-option-helvetica",
    wideClassName: "",
    shortBeatsOnly: false,
  },
  // Handwritten
  "playpen-sans": {
    family: "font-beat-playpen",
    label: "Playpen Sans",
    variable: playpen.variable,
    className: "type-option-playpen",
    wideClassName: "",
    shortBeatsOnly: false,
  },
  "klee-one": {
    family: "font-beat-klee",
    label: "Klee One",
    variable: klee.variable,
    className: "type-option-klee",
    wideClassName: "",
    shortBeatsOnly: false,
  },
};
