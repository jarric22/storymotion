import "server-only";
import { getStoryByLinkCached } from "./db";
import { readWriter } from "./link";
import { type ScrimStrength, sceneScrim } from "./scrim";
import {
  type Story,
  type TextPosition,
  sceneKind,
  sceneTextPosition,
  storySongs,
  storyTextPosition,
} from "./types";

/** The example story: `username/slug`, Live, shown on the landing page and
 * beside sign in. */
const DEFAULT_FEATURED = "jarric/baseball-love-letter2";
/** The phone plays at most this many scenes. */
const PHONE_SCENES = 8;
/**
 * How the phone plays each scene, in turn (repeating past six), to show
 * every way a story can play: Slide typed, Scroll, Slide faded in.
 */
const PLAYS = ["typer", "scroll", "fade", "scroll", "typer", "fade"] as const;
/** At most this many of a scene's lines: Slide beats, Scroll paragraphs. */
const PHONE_LINES = { typer: 3, fade: 3, scroll: 4 };

/** One scene for the landing page's phone: its photo and lines. */
export interface FeaturedScene {
  storagePath: string;
  focalX: number;
  focalY: number;
  /** How the phone plays it: Slide, its lines typed (`typer`) or faded in
   * (`fade`) one by one; or Scroll, its lines as paragraphs rising over the
   * photo. */
  play: (typeof PLAYS)[number];
  lines: string[];
  /** Where its text sits and how strong its scrim is, as in the reader. */
  position: TextPosition;
  scrim: ScrimStrength;
}

/** The story's first song, for the phone's song bar. */
export interface FeaturedSong {
  title: string;
  artist: string;
  artworkPath?: string;
}

export interface FeaturedStory {
  title: string;
  beatFont: Story["settings"]["beatFont"];
  /** Its first song, or null when it isn't scored. */
  song: FeaturedSong | null;
  scenes: FeaturedScene[];
}

/** A story from a `username/slug` setting (Live only, unless `drafts`). */
async function storyAt(link: string | undefined, drafts = false) {
  const [username, slug] = (link ?? "").trim().replace(/^\//, "").split("/");
  if (!username || !slug) return null;
  const story = await getStoryByLinkCached(
    readWriter(username).username,
    slug
  ).catch(() => null);
  if (!story || (!drafts && story.status !== "published")) return null;
  return story;
}

/** How many Scroll scenes come before scene `at`. */
function scrollsBefore(at: number): number {
  return Array.from({ length: at }, (_, j) => PLAYS[j % PLAYS.length]).filter(
    (p) => p === "scroll"
  ).length;
}

/** A Scroll scene's text position: the Scroll reader's, its desktop column
 * alternating right, left, right… (`nth` counts the Scroll scenes before). */
function scrollPosition(
  story: Parameters<typeof storyTextPosition>[0],
  nth: number
): TextPosition {
  const position = storyTextPosition({ ...story, mode: "scroll" });
  return {
    ...position,
    desktop: { ...position.desktop, h: nth % 2 === 0 ? "right" : "left" },
  };
}

/**
 * What the landing page's phone and the sign-in TV play (DESIGN-SYSTEM.md →
 * Landing): PHONE_STORY (`username/slug`), a short story made for it, or,
 * when that isn't set or found, the example story, FEATURED_STORY (default
 * Baseball Love Letter 2), only while it's Live. PHONE_STORY may stay a
 * draft: the phone is its only audience, and only the site's owner sets it;
 * its edits show straight away. Null when neither is there (the pages then
 * show their quiet fallbacks). Its first scenes with words, each played as
 * `PLAYS` says, whatever the story's own mode and pace. Only looks up the
 * example when it's needed.
 */
export async function getPhoneStory(): Promise<FeaturedStory | null> {
  return (
    (await featuredFrom(process.env.PHONE_STORY, true)) ??
    (await featuredFrom(process.env.FEATURED_STORY || DEFAULT_FEATURED))
  );
}

async function featuredFrom(
  link: string | undefined,
  drafts = false
): Promise<FeaturedStory | null> {
  const story = await storyAt(link, drafts);
  if (!story) return null;

  // Scenes with words and a photo (one whose photo is gone is skipped, not
  // an error: these pages must always render).
  const scenes = story.scenes
    .flatMap((s) => {
      const media = story.media.find((m) => m.id === s.mediaId);
      const lines = s.beats.map((b) => b.text).filter((t) => t.trim());
      return sceneKind(s) === "scene" && media && lines.length
        ? [{ scene: s, media, lines }]
        : [];
    })
    .slice(0, PHONE_SCENES)
    .map(({ scene: s, media, lines }, i): FeaturedScene => {
      const play = PLAYS[i % PLAYS.length];
      return {
        storagePath: media.storagePath,
        focalX: media.focal.x,
        focalY: media.focal.y,
        play,
        lines: lines.slice(0, PHONE_LINES[play]),
        // Scroll: where the Scroll reader puts its text (bottom left on a
        // phone); on desktop (the sign-in TV) a column, the first on the
        // right, the next on the left, and so on.
        position:
          play === "scroll"
            ? scrollPosition(story, scrollsBefore(i))
            : sceneTextPosition(story, s),
        scrim: sceneScrim(media, s),
      };
    });
  const [first] = storySongs(story);
  return {
    title: story.title,
    beatFont: story.settings.beatFont,
    song: first
      ? {
          title: first.title,
          artist: first.artist,
          artworkPath: first.artworkPath,
        }
      : null,
    scenes,
  };
}
