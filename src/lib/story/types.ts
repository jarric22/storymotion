/**
 * The shape of a Storymotion story, shared by the readers, the editor and
 * (from build step 7) the database. See PRD.md → "Editor: scenes and beats"
 * and "Build plan for Claude Code → Data model".
 *
 * A story is an ordered list of scenes; a scene is one photo (or short video)
 * with an ordered list of beats; a beat is a chunk of text shown over its
 * scene's image. Order is the array order (the database stores `position`).
 *
 * Fields that get queried or filtered (owner, status, slug, mode) are plain
 * fields and will become columns. Everything only the reader uses lives in a
 * typed `settings` object per story, scene and beat, and will be stored as
 * JSON, so adding a setting never needs a migration.
 */

/** How the story is rendered. The storyboard is the same for both. */
export type StoryMode = "slide" | "scroll";

/** Slide only: beats type out at typer pace, or fade in. */
export type Pace = "typer" | "fade";

export type StoryStatus = "draft" | "published";

/**
 * The beat typeface. `plex-sans` is the default; the rest match the
 * `option-*` type styles in design-system/tokens.json.
 */
export type BeatFont =
  | "plex-sans"
  | "newsreader"
  | "cormorant"
  | "fraunces"
  | "courier"
  | "anton"
  | "caveat";

/** Where story text sits on a phone (portrait): a band across the screen. */
export type PhoneTextPosition = "bottom" | "center" | "top";

/** Where story text sits on desktop (landscape): a column. */
export type DesktopTextPosition = "left" | "center" | "right";

/** Where the text block sits, per screen shape. The scrim follows it. */
export interface TextPosition {
  phone: PhoneTextPosition;
  desktop: DesktopTextPosition;
}

/** How the lines of a beat line up inside the text block. */
export type TextAlign = "left" | "center" | "right";

/** How the scene's image arrives. Dissolve is the default. */
export type SceneTransition = "dissolve" | "dip-to-black";

/**
 * The soundtrack. Song-scored stories only link out to the reader's own music
 * app; Storymotion never plays the song (PRD → Pillar 2). Mood scores come
 * after the MVP.
 */
export type Scoring =
  | { kind: "silent" }
  | {
      kind: "song";
      title: string;
      artist: string;
      spotifyUrl?: string;
      appleMusicUrl?: string;
      /** Cover art in the `media` bucket (copied in, never hotlinked). */
      artworkPath?: string;
    };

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
  beatFont: BeatFont;
  scoring: Scoring;
  /** Default text position; a scene can override it. */
  textPosition: TextPosition;
  /** How lines align, for the whole story. */
  textAlign: TextAlign;
}

/** Scene settings. Anything left out uses the story's or the default. */
export interface SceneSettings {
  /** Defaults to "dissolve". */
  transition?: SceneTransition;
  /** Extra darkening on top of the measured scrim, 0–1. Never lighter. */
  scrimAdjust?: number;
  /** Slide only: overrides the story's pace for this scene. */
  pace?: Pace;
  /** Overrides the story's text position, e.g. when the subject is at the bottom. */
  textPosition?: Partial<TextPosition>;
  /** Scroll only. */
  scroll?: {
    /** Phone: image full screen (default), or the top half fading into the text. */
    phoneImage?: "full" | "half";
    /**
     * Phone: for wide photos, pan across the full-height photo as the reader
     * scrolls through the scene (instead of the zoom drift), so the whole
     * photo is seen. Off by default: the focal point sets a still crop.
     */
    phonePan?: "left-to-right" | "right-to-left";
  };
}

export interface BeatSettings {
  /** Scroll: a section title, set in the display face instead of body text. */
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
  /** The owner's profile id. Null for hand-written seed stories. */
  authorId: string | null;
  title: string;
  byline: string;
  slug: string;
  status: StoryStatus;
  mode: StoryMode;
  coverMediaId: string;
  /** The original post, if the story was imported. */
  sourceUrl?: string;
  /** ISO 8601 timestamp. Null while a draft. */
  publishedAt: string | null;
  settings: StorySettings;
  scenes: Scene[];
  /** Every photo and video the story uses. Scenes point at these by id. */
  media: Media[];
}

export const DEFAULT_TRANSITION: SceneTransition = "dissolve";
export const DEFAULT_FOCAL: FocalPoint = { x: 0.5, y: 0.5 };

export const DEFAULT_TEXT_POSITION: TextPosition = {
  phone: "bottom",
  desktop: "left",
};

/** A scene's text position: its own override, else the story's. */
export function sceneTextPosition(story: Story, scene: Scene): TextPosition {
  return { ...story.settings.textPosition, ...scene.settings.textPosition };
}
