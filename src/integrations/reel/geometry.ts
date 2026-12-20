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
  /**
   * Instagram draws its own controls over a Reel: the Reels header along
   * the top, the account and a line of caption along the bottom (the
   * like, comment and share buttons up the right, beside it). Text keeps
   * clear of the header and the caption, but not much more: the sides
   * are the readers' own 24 px, so lines break as they do on a phone.
   * Photos and their darkening still fill the frame.
   */
  safe: { top: 64, bottom: 104, left: 24, right: 24 },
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
 * Scroll in a reel: the readers' phone band (`PHONE_BAND`: 40–94%) and
 * reading line (70%), raised a little, clear of Instagram's caption.
 */
export const REEL_SCROLL = {
  band: { top: 0.34, bottom: 0.86, fadeOut: 0.14 },
  /** Where the line being read sits, and where the first lines open. */
  line: 0.64,
  start: 0.74,
} as const;

export const pixelWidth = 1080;
export const pixelHeight = 1920;
