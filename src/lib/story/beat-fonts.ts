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
 * preloaded, so a page only downloads the one its story uses. Each loads
 * its italic and bold where it has them (`*italic*`, `**bold**` in a
 * beat); a browser only fetches those files when a story uses them.
 */

// Preloaded: the default, so most stories' first lines are already in it.
const newsreader = Newsreader({
  style: ["normal", "italic"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-newsreader",
});

const lora = Lora({
  style: ["normal", "italic"],
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-lora",
});

const playfair = Playfair_Display({
  style: ["normal", "italic"],
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-playfair",
});

const cormorant = Cormorant_Garamond({
  weight: ["500", "700"],
  style: ["normal", "italic"],
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-cormorant",
});

const courier = Courier_Prime({
  weight: ["400", "700"],
  style: ["normal", "italic"],
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-courier-prime",
});

const josefin = Josefin_Sans({
  style: ["normal", "italic"],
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
  /** Desktop (`desktop:`) type style: the phone's is 22px for every
   * font, the desktop's tuned per font. */
  wideClassName: string;
  /** Suits short beats only: the editor warns on long ones (none today). */
  shortBeatsOnly: boolean;
  /** Has a true italic: Italic is offered, and `*words*` show slanted.
   * Without one, they show plain (no faked slant). */
  italic: boolean;
  /** Has a weight well above its own: Bold is offered (700). */
  bold: boolean;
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
    wideClassName: "desktop:type-option-newsreader-wide",
    shortBeatsOnly: false,
    italic: true,
    bold: true,
  },
  lora: {
    family: "font-beat-lora",
    label: "Lora",
    variable: lora.variable,
    className: "type-option-lora",
    wideClassName: "desktop:type-option-lora-wide",
    shortBeatsOnly: false,
    italic: true,
    bold: true,
  },
  playfair: {
    family: "font-beat-playfair",
    label: "Playfair Display",
    variable: playfair.variable,
    className: "type-option-playfair",
    wideClassName: "desktop:type-option-playfair-wide",
    shortBeatsOnly: false,
    italic: true,
    bold: true,
  },
  cormorant: {
    family: "font-beat-cormorant",
    label: "Cormorant Garamond",
    variable: cormorant.variable,
    className: "type-option-cormorant",
    wideClassName: "desktop:type-option-cormorant-wide",
    shortBeatsOnly: false,
    italic: true,
    bold: true,
  },
  courier: {
    family: "font-beat-courier",
    label: "Courier Prime",
    variable: courier.variable,
    className: "type-option-courier",
    wideClassName: "desktop:type-option-courier-wide",
    shortBeatsOnly: false,
    italic: true,
    bold: true,
  },
  // Sans
  "plex-sans": {
    family: "font-beat",
    label: "IBM Plex Sans",
    variable: "",
    className: "type-beat",
    wideClassName: "desktop:type-beat-wide",
    shortBeatsOnly: false,
    italic: true,
    bold: true,
  },
  "josefin-sans": {
    family: "font-beat-josefin",
    label: "Josefin Sans",
    variable: josefin.variable,
    className: "type-option-josefin",
    wideClassName: "desktop:type-option-josefin-wide",
    shortBeatsOnly: false,
    italic: true,
    bold: true,
  },
  helvetica: {
    family: "font-beat-helvetica",
    label: "Helvetica",
    variable: "",
    className: "type-option-helvetica",
    wideClassName: "desktop:type-option-helvetica-wide",
    shortBeatsOnly: false,
    italic: true,
    bold: true,
  },
  // Handwritten
  "playpen-sans": {
    family: "font-beat-playpen",
    label: "Playpen Sans",
    variable: playpen.variable,
    className: "type-option-playpen",
    wideClassName: "desktop:type-option-playpen-wide",
    shortBeatsOnly: false,
    // Handwritten: no italic.
    italic: false,
    bold: true,
  },
  "klee-one": {
    family: "font-beat-klee",
    label: "Klee One",
    variable: klee.variable,
    className: "type-option-klee",
    wideClassName: "desktop:type-option-klee-wide",
    shortBeatsOnly: false,
    // Handwritten, already 600 (its heaviest): neither.
    italic: false,
    bold: false,
  },
};
