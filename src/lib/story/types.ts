/**
 * The shape of an Antenna story, shared by the readers, the editor and
 * the database. See DESIGN-SYSTEM.md → "Two StoryModes" and
 * ARCHITECTURE.md → the schema.
 *
 * A story is an ordered list of scenes; a scene is one photo (or short video)
 * with an ordered list of beats; a beat is a chunk of text shown over its
 * scene's image. Order is the array order (the database stores `position`).
 *
 * Fields that get queried or filtered (owner, status, slug, mode) are columns
 * in prisma/schema.prisma. Everything only the reader uses lives in a typed
 * `settings` object per story, scene and beat, stored as JSON, so adding a
 * setting never needs a migration. `src/lib/story/db.ts` maps rows to these.
 */

import type { ReaderLink } from "../reader-link.ts";

/** How the story is rendered. The storyboard is the same for both. */
export type StoryMode = "slide" | "scroll";

/** Slide only: beats type out at typer pace, or fade in. */
export type Pace = "typer" | "fade";

/** How long a breather (a scene with no text) holds when auto-playing. */
export type BreatherLength = "short" | "medium" | "long";

export type StoryStatus = "draft" | "published";

/**
 * The beat typeface. `newsreader` is the default for new stories; the rest
 * match the `option-*` type styles in design-system/tokens.json. Serif,
 * then sans, then handwritten (the picker's order, `BEAT_FONTS`).
 */
export type BeatFont =
  | "newsreader"
  | "lora"
  | "playfair"
  | "cormorant"
  | "courier"
  | "plex-sans"
  | "josefin-sans"
  | "helvetica"
  | "playpen-sans"
  | "klee-one";

/** Fonts that were offered once, and what a story saved with one reads in
 * now (`beatFontOf`). */
const RETIRED_FONTS: Record<string, BeatFont> = {
  fraunces: "lora",
  anton: "josefin-sans",
  caveat: "playpen-sans",
};

/** A stored font, as one of today's (a retired one mapped; anything
 * unknown is the default). */
export function beatFontOf(stored: unknown): BeatFont {
  const font = String(stored ?? "");
  if (Object.hasOwn(RETIRED_FONTS, font)) return RETIRED_FONTS[font];
  return BEAT_FONT_IDS.includes(font as BeatFont)
    ? (font as BeatFont)
    : "newsreader";
}

/** Every font id, in the picker's order. */
export const BEAT_FONT_IDS: readonly BeatFont[] = [
  "newsreader",
  "lora",
  "playfair",
  "cormorant",
  "courier",
  "plex-sans",
  "josefin-sans",
  "helvetica",
  "playpen-sans",
  "klee-one",
];

/** Up/down in the 3 × 3 text position grid. */
export type Vertical = "top" | "center" | "bottom";

/** Left/right in the 3 × 3 text position grid. */
export type Horizontal = "left" | "center" | "right";

/**
 * One cell of the 3 × 3 grid. On a phone the text is a full-width band:
 * `v` is where it sits, `h` how its lines align. On desktop it's a column:
 * `v` is where it sits, `h` which side it's on, and its lines align to
 * that side.
 */
export interface Placement {
  v: Vertical;
  h: Horizontal;
}

/** Where the text sits, per screen shape. The scrim follows it. */
/** The two screens a story lays itself out for. */
export type Screen = "phone" | "desktop";

export interface TextPosition {
  phone: Placement;
  desktop: Placement;
}

/**
 * The title page has fewer places than a scene: a band on phones (top and
 * bottom left-aligned, center centered) and a column on desktop, vertically
 * centered, its lines centered in the middle and left-aligned on either side.
 */
export interface CoverPosition {
  phone: Vertical;
  desktop: Horizontal;
}

/**
 * A song the reader puts on in their own music app; Antenna only links
 * out and never plays it (PRD → Pillar 2). Each lives on a Song page in the
 * story's sequence; a story with none is silent.
 */
export interface Song {
  title: string;
  artist: string;
  spotifyUrl?: string;
  appleMusicUrl?: string;
  /** Cover art in the `media` bucket (copied in, never hotlinked). */
  artworkPath?: string;
}

/**
 * What a page in the story's sequence is. A scene is a photo with beats (or
 * none: a breather). A section opens a part with a title page; a song asks
 * the reader to put a song on. The story's own title page always comes
 * first and isn't one of these.
 */
export type SceneKind = "scene" | "section" | "song";

/** A point in an image, 0–1 from the left and from the top. */
export interface FocalPoint {
  x: number;
  y: number;
}

/** A photo or short video, stored in the Supabase `media` bucket. */
export interface Media {
  id: string;
  kind: "image" | "video";
  /** Path inside the `media` bucket. Turn it into a URL with `mediaUrl()`. */
  storagePath: string;
  width: number;
  height: number;
  alt: string;
  caption?: string;
  /** Sets the crop on phone and desktop, and the direction of the drift. */
  focal: FocalPoint;
  /**
   * Brightness of the text area, 0 (black) to 1 (white), measured at import
   * to set the scrim. Unmeasured until the import pipeline (build step 9).
   */
  luminance?: number;
  /** Where the file came from, if it was imported. */
  sourceUrl?: string;
}

export interface StorySettings {
  /** Slide only. */
  pace: Pace;
  /**
   * Either mode: Slide's beats advance on their own (either pace), and
   * Scroll's essay drifts up on its own (the reader can hold or pause).
   * Left out: on for Slide, off for Scroll (the writer turns it on). See
   * `autoPlays()`.
   */
  autoPlay?: boolean;
  beatFont: BeatFont;
  /**
   * Default text position; a scene can override it. In Scroll only the
   * desktop column's side applies: text is left-aligned, and on a phone it
   * reads full width over the bottom darkening.
   */
  textPosition: TextPosition;
  /** The title page. Left out: the title is centered on both screens. */
  cover?: {
    textPosition?: Partial<CoverPosition>;
  };
}

/** Scene settings. Anything left out uses the story's or the default. */
export interface SceneSettings {
  /**
   * Darkness behind the text, 0–1 (the slider shows 0–100). Left out: the
   * automatic darkness for the photo. Lighter or darker are both allowed,
   * down to the contrast floor once the photo's brightness is measured.
   */
  scrim?: number;
  /**
   * Slide only: overrides the story's pace for this scene, auto-play or
   * not. See `scenePace()`.
   */
  pace?: Pace;
  /** A breather's length when the story auto-plays. Left out: medium. */
  breather?: BreatherLength;
  /** Overrides the story's text position, e.g. when the subject is at the bottom. */
  textPosition?: Partial<TextPosition>;
  /** A section or song page rather than a scene. Left out: a scene. */
  kind?: "section" | "song";
  /** A section page's words: a big title, with an optional small label. */
  section?: { label?: string; title: string };
  /** A section page's title position. Left out: centered. */
  titlePosition?: Partial<CoverPosition>;
  /** A song page's song. */
  song?: Song;
}

export interface BeatSettings {
  /**
   * A section heading, set in the display face instead of the beat font.
   * Scroll: a chapter title in the essay. Slide: a chapter card, its own
   * beat, arriving whole (never typed out).
   */
  style?: "heading";
  /** Slide only: keep this beat on screen at least this long, in ms. */
  holdMs?: number;
}

export interface Beat {
  id: string;
  text: string;
  settings: BeatSettings;
}

export interface Scene {
  id: string;
  mediaId: string;
  settings: SceneSettings;
  beats: Beat[];
}

export interface Story {
  id: string;
  /** The owner's profile id. */
  authorId: string;
  title: string;
  byline: string;
  slug: string;
  status: StoryStatus;
  mode: StoryMode;
  /** Null only for a draft with no photos yet (Write it here): its first
   * scene's photo becomes the cover. A Live story always has one. */
  coverMediaId: string | null;
  /** The original post, if the story was imported. */
  sourceUrl?: string;
  /** Where the end card sends readers: the original post, else where the
   * writer writes (from their profile). Left out when there's neither. */
  readerLink?: ReaderLink;
  /** ISO 8601 timestamp. Null while a draft. */
  publishedAt: string | null;
  settings: StorySettings;
  scenes: Scene[];
  /** Every photo and video the story uses. Scenes point at these by id. */
  media: Media[];
}

export const DEFAULT_FOCAL: FocalPoint = { x: 0.5, y: 0.5 };

export const DEFAULT_TEXT_POSITION: TextPosition = {
  phone: { v: "bottom", h: "left" },
  desktop: { v: "center", h: "left" },
};

/** A new story's settings: Typer pace, Newsreader, the default places. */
export const NEW_STORY_SETTINGS: StorySettings = {
  pace: "typer",
  beatFont: "newsreader",
  textPosition: DEFAULT_TEXT_POSITION,
};

/**
 * Scroll text flows down the whole screen, so only the desktop column's side
 * is a choice: on a phone it reads full width in the lower band (over the
 * bottom darkening), and lines are always left-aligned.
 */
function forScroll(position: TextPosition): TextPosition {
  return {
    phone: { v: "bottom", h: "left" },
    desktop: { v: "center", h: position.desktop.h },
  };
}

/** The story's own text position, as each StoryMode uses it. */
export function storyTextPosition(
  story: Pick<Story, "mode" | "settings">
): TextPosition {
  const position = story.settings.textPosition;
  return story.mode === "scroll" ? forScroll(position) : position;
}

/** A scene's text position: its own override (per screen), else the story's. */
export function sceneTextPosition(
  story: Pick<Story, "mode" | "settings">,
  scene: Pick<Scene, "settings">
): TextPosition {
  const position = {
    ...story.settings.textPosition,
    ...scene.settings.textPosition,
  };
  return story.mode === "scroll" ? forScroll(position) : position;
}

/** The title page's phone cell for a band. */
export function coverPhoneCell(v: Vertical): Placement {
  return { v, h: v === "center" ? "center" : "left" };
}

/** The title page's desktop cell for a column. */
export function coverDesktopCell(h: Horizontal): Placement {
  return { v: "center", h };
}

/**
 * How text lines align on desktop: centered in the center column, else
 * left-aligned, the right column too (it reads like a caption, ragged edge
 * toward the margin). Beats, the title and section pages alike.
 */
export function desktopLineAlign(h: Horizontal): Horizontal {
  return h === "center" ? "center" : "left";
}

/** The title page's position when the writer hasn't chosen one. */
export const DEFAULT_COVER_POSITION: CoverPosition = {
  phone: "center",
  desktop: "center",
};

/** The title page's position, as saved or the centered default. */
export function coverPosition(story: Pick<Story, "settings">): CoverPosition {
  return { ...DEFAULT_COVER_POSITION, ...story.settings.cover?.textPosition };
}

/** Where the title sits on the cover, in either mode (see CoverPosition). */
export function coverTextPosition(
  story: Pick<Story, "settings">
): TextPosition {
  const { phone, desktop } = coverPosition(story);
  return { phone: coverPhoneCell(phone), desktop: coverDesktopCell(desktop) };
}

/** True when a story moves on its own, as its author chose: Slide (typed
 * or faded in) unless they turned it off; Scroll (the essay drifts up)
 * only if they turned it on. */
export function autoPlays(story: Pick<Story, "mode" | "settings">): boolean {
  return story.mode === "scroll"
    ? story.settings.autoPlay === true
    : story.settings.autoPlay !== false;
}

/** A scene's pace: its override, else the story's (auto-play or not). */
export function scenePace(
  story: Pick<Story, "mode" | "settings">,
  scene: Pick<Scene, "settings">
): Pace {
  return scene.settings.pace ?? story.settings.pace;
}

/** What a page in the sequence is (see SceneKind). */
export function sceneKind(scene: Pick<Scene, "settings">): SceneKind {
  return scene.settings.kind ?? "scene";
}

/**
 * Something for readers: a cover and at least one scene (a section or song
 * page alone isn't a story). Publishing needs it, and a Live story keeps it.
 */
export function hasSomethingToRead(
  coverMediaId: string | null,
  scenes: Pick<Scene, "settings">[]
): boolean {
  return coverMediaId !== null && scenes.some((s) => sceneKind(s) === "scene");
}

/** Every song in the story, in reading order. */
export function storySongs(story: Pick<Story, "scenes">): Song[] {
  return story.scenes.flatMap((scene) =>
    sceneKind(scene) === "song" && scene.settings.song
      ? [scene.settings.song]
      : []
  );
}

/** A section page's title position: its own, else centered. */
export function sectionTextPosition(
  scene: Pick<Scene, "settings">
): TextPosition {
  const { phone, desktop } = {
    ...DEFAULT_COVER_POSITION,
    ...scene.settings.titlePosition,
  };
  return { phone: coverPhoneCell(phone), desktop: coverDesktopCell(desktop) };
}

/**
 * Song pages sit on the photo before them (the cover for one that comes
 * first), so switching to the music app never changes the picture. Applied
 * on every save, so a moved song or a swapped photo before it stays right.
 */
export function withSongPhotos<S extends Pick<Scene, "mediaId" | "settings">>(
  scenes: S[],
  coverMediaId: string | null
): S[] {
  let before = coverMediaId;
  return scenes.map((scene) => {
    if (sceneKind(scene) !== "song") {
      before = scene.mediaId;
      return scene;
    }
    // No photo before it (no cover yet): it keeps its own. The editor
    // offers no song before the first photo, so this is only a safeguard.
    if (before === null || scene.mediaId === before) return scene;
    return { ...scene, mediaId: before };
  });
}
