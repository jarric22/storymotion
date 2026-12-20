/**
 * The reel's frame. Everything is laid out on a 360 × 640 phone screen
 * (9:16, the readers' own phone layout) and drawn at 3×: 1080 × 1920, the
 * size Instagram plays Reels at.
 */
export const REEL = {
  /** The screen the story is laid out on, in CSS px. */
  width: 360,
  height: 640,
  /** Drawn at this many pixels per CSS px. */
  scale: 3,
  fps: 30,
  /**
   * Instagram draws its own controls over a Reel: the account and caption
   * along the bottom, the like, comment and share buttons up the right,
   * the Reels header along the top. Text stays inside these margins (CSS
   * px); photos and their darkening still fill the frame.
   */
  safe: { top: 88, bottom: 156, left: 24, right: 48 },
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
  /** Past this, the length shows a note: short reels travel furthest. */
  shortMs: 90_000,
  /** H.264 bitrate (bits/s): at most ~45 MB a minute (slow drift and
   * still text need far less), crisp text at 1080p. */
  bitrate: 6_000_000,
} as const;

/**
 * Scroll in a reel: the readers' phone band (`PHONE_BAND`) and reading
 * line, raised into the part of the frame Instagram leaves clear.
 */
export const REEL_SCROLL = {
  band: { top: 0.28, bottom: 0.74, fadeOut: 0.14 },
  /** Where the line being read sits, and where the first lines open. */
  line: 0.56,
  start: 0.64,
} as const;

export const pixelWidth = REEL.width * REEL.scale;
export const pixelHeight = REEL.height * REEL.scale;
