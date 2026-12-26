/**
 * The reel's frame. Everything is laid out on a phone screen as wide as
 * an iPhone's (390 px, as the editor's phone frame), so type is the size
 * it reads at on a phone and lines break where they do there; 9:16 tall
 * (390 × 693⅓), drawn at 1080 × 1920, the size Instagram plays Reels at.
 */
const WIDTH = 390;
export const REEL = {
  /** The screen the story is laid out on, in CSS px. */
  width: WIDTH,
  height: (WIDTH * 16) / 9,
  /** Drawn at this many pixels per CSS px (1080 wide). */
  scale: 1080 / WIDTH,
  fps: 30,
  /** The title page holds this long before the story begins (a reader
   * would tap). */
  coverMs: 3000,
  /** A section page holds as Scroll's auto-play passes one. */
  sectionMs: 3500,
  /** The closing card: fading in, then holding. */
  endInMs: 1400,
  endHoldMs: 4000,
  /** Starting mid-story: the photo alone, before the first line. */
  leadInMs: 600,
  /**
   * Instagram takes Reels up to 20 minutes (3 minutes for one to be
   * shown to people who don't follow you yet); a phone makes a long one
   * slowly, so a reel here is at most this long.
   */
  maxMs: 180_000,
  /**
   * For Instagram (Story and Reel): a song there plays for 90 seconds at
   * most, and the video is a hook, sending people on to the whole piece,
   * not the place to read it.
   */
  instagramMaxMs: 90_000,
  /** H.264 bitrate (bits/s): at most ~45 MB a minute (slow drift and
   * still text need far less), crisp text at 1080p. */
  bitrate: 6_000_000,
} as const;

export type ReelFormat = "original" | "story" | "reel";

/** The longest video made here in a version. */
export function reelMaxMs(format: ReelFormat): number {
  return format === "original" ? REEL.maxMs : REEL.instagramMaxMs;
}

export interface ReelBand {
  top: number;
  bottom: number;
  fadeOut: number;
  /** Lines fade in over this much above `bottom`, each on its own, and
   * nothing shows below it: Instagram's controls are there. Without it,
   * as in the reader, a paragraph fades in whole as its top line rises. */
  fadeIn?: number;
}

/**
 * What one kind of video lays its text out around. Margins are CSS px on
 * the 390 × 693 screen; Scroll's band and line are fractions of its
 * height (as `PHONE_BAND` and `MOTION.scrollAutoPlay.linePhone`).
 */
export interface FrameFormat {
  margin: { top: number; bottom: number; left: number; right: number };
  /** Centred text gets the same room above and below (the frame's true
   * middle), rather than the margins' own. */
  evenCentre: boolean;
  /** The reader's spacer under the title page's byline (room for "Tap to
   * begin"). */
  coverSpacer: boolean;
  scroll: { band: ReelBand; line: number; start: number };
  /** Type at this share of the reader's size (1: the reader's). */
  textScale: number;
}

/** What Instagram cuts off each side of a Reel on a tall phone (a 9:16
 * video filling a taller screen), in the 390-wide screen's px. */
export const REEL_CROP = 20;

/**
 * - Original: the reader exactly (`textFrameClasses`, `PHONE_BAND`), for
 *   the camera roll or a computer.
 * - Story: Instagram's progress bars and account sit over the top; on a
 *   modern phone the reply bar sits under the video, not over it, so text
 *   comes nearly as low as the reader's.
 * - Reel: the Reels header over the top, the account, caption and audio
 *   over the bottom, the like · comment · share buttons up the right.
 *   Instagram fills a tall phone's screen with a Reel, cutting about
 *   `REEL_CROP` off each side, so the sides are measured from there.
 */
export const FORMATS: Record<ReelFormat, FrameFormat> = {
  original: {
    margin: { top: 80, bottom: 64, left: 24, right: 24 },
    evenCentre: false,
    coverSpacer: true,
    scroll: {
      band: { top: 0.4, bottom: 0.94, fadeOut: 0.15 },
      line: 0.7,
      start: 0.8,
    },
    textScale: 1,
  },
  story: {
    // As Reel's top and sides, in case a phone fills its screen with a
    // Story too (cutting `REEL_CROP` off each side).
    margin: {
      top: 112,
      bottom: 48,
      left: REEL_CROP + 24,
      right: REEL_CROP + 24,
    },
    evenCentre: true,
    coverSpacer: false,
    scroll: {
      band: { top: 0.38, bottom: 0.92, fadeOut: 0.15, fadeIn: 0.06 },
      line: 0.68,
      start: 0.78,
    },
    textScale: 1,
  },
  reel: {
    margin: {
      top: 112,
      bottom: 128,
      left: REEL_CROP + 24,
      right: REEL_CROP + 56,
    },
    evenCentre: true,
    coverSpacer: false,
    scroll: {
      band: { top: 0.32, bottom: 0.82, fadeOut: 0.14, fadeIn: 0.06 },
      line: 0.62,
      start: 0.72,
    },
    // Less room between the header, the caption and the buttons: type a
    // size down.
    textScale: 0.9,
  },
};

/** Title, section and closing pages: the reader's roomier side margin
 * for their large type. */
export const WIDE_SIDE = 32;

export const pixelWidth = 1080;
export const pixelHeight = 1920;
