/**
 * Every number the import guesses with, in one place, each with its reason
 * (DESIGN-SYSTEM.md → New story). The guessers (`guessPairing`,
 * `guessMode`, `guessPace` in `scenes.ts`; `isSmall`, `coverAt` in
 * `plan.ts`) read only these, so tuning happens here. Words assume about
 * 5 to a line at the beat size on a phone.
 *
 * A score is a list of bands: `[at most, points]`, checked in order, with
 * `over` for anything past the last.
 */

/** A scale of bands: the points for the first band `value` fits in. */
export interface Bands {
  bands: readonly (readonly [max: number, points: number])[];
  over: number;
}

/** Points for a value on a scale of bands. */
export function band(value: number, scale: Bands): number {
  for (const [max, points] of scale.bands) if (value <= max) return points;
  return scale.over;
}

export const GUESS = {
  /** Paragraphs of this many words or more are prose, the writing itself
   * (more than a one-liner): the typical paragraph is measured over these,
   * so captions, dates and one-liners don't drag it down (they count on
   * their own, as one-liners); Start from scratch's Mode preview opens on
   * the first one. */
  proseMinWords: 13,

  pairing: {
    /** Lopsided scores this far apart are sure on their own. */
    sureMargin: 2,
    /** Votes for how the document opens: a photo before any writing puts
     * words after their photos. Counts most. */
    openingVotes: 2,
    /** Votes for each heading right before a photo (that photo starts the
     * part; its words follow). */
    headingVotes: 1,
  },

  mode: {
    /** Sure Scroll, whatever else. */
    sureScroll: {
      /** A paragraph over this won't fit a phone's screen in Slide: about
       * 20 lines, the 70% of the room the editor flags as a long beat. */
      overflowWords: 100,
      /** This share of paragraphs or more won't fit. */
      overflowShare: 0.25,
      /** More taps than this. */
      taps: 100,
      /** A photo per this many words or more: too few photos for Slide. */
      wordsPerPhoto: 400,
    },
    /** Each lean: + Slide, − Scroll. */
    lean: {
      /** The typical prose paragraph: 50 words or fewer fits Slide well
       * (under half a phone's screen), 60 at most. */
      typicalWords: {
        bands: [
          [50, 2],
          [60, 1],
          [80, -1],
        ],
        over: -2,
      },
      /** Paragraphs too long for a screen (over `overflowWords`): over
       * this share leans Scroll. */
      overflowShare: 0.1,
      overflowPoints: -1,
      /** Taps: past 50, Slide starts to feel like work. */
      taps: {
        bands: [
          [30, 1],
          [50, 0],
          [80, -1],
        ],
        over: -2,
      },
      /** Length: a long read leans to the layout built for one. */
      words: {
        bands: [
          [800, 1],
          [1500, 0],
        ],
        over: -1,
      },
      /** Words per photo: dense photos want their moment (in Scroll they'd
       * barely land); sparse ones leave Slide's screens bare. */
      wordsPerPhoto: {
        bands: [
          [100, 1],
          [200, 0],
        ],
        over: -1,
      },
    },
    /** A lean this strong either way is sure. */
    sureLean: 2,
    /** Level: past this many taps Scroll, else Slide. */
    tieTaps: 50,
  },

  pace: {
    /** The typical prose beat (+ Typer, − Beat): a one-liner types in
     * about a second; a 60-word beat takes 4 to 5 seconds, and the reader
     * waits on the cursor. */
    typicalWords: {
      bands: [
        [20, 2],
        [35, 1],
        [50, 0],
        [70, -1],
      ],
      over: -2,
    },
    /** A one-liner: about two lines on a phone. */
    oneLinerWords: 12,
    /** Half the beats or more one-liners: +1. */
    oneLinerShare: 0.5,
    oneLinerPoints: 1,
    /** A long beat to type: about 12 lines. */
    longWords: 60,
    /** A quarter or more long: −1. */
    longShare: 0.25,
    longPoints: -1,
    /** Typer at this lean or above (the default wins a tie). */
    typerFrom: 0,
  },

  photo: {
    /** Fine full screen on a phone: a 390 × 844 screen at twice the
     * pixels, stretched at most a quarter. */
    phone: { minHeight: 1350, minWidth: 625 },
    /** Fine full screen on a desktop. */
    desktop: { minWidth: 1280, minHeight: 800 },
    /** A first photo under this on its long side is too small even for a
     * cover the writer chose: another stands in. */
    coverMinPx: 800,
  },
} as const;
