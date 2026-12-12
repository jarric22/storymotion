import "server-only";
import { getStoryByLink } from "./db";
import { getMedia } from "./media";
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

export interface FeaturedStory {
  /** Its link: `/username/slug`. */
  href: string;
  title: string;
  byline: string;
  beatFont: Story["settings"]["beatFont"];
  scored: boolean;
  cover: { storagePath: string; focalX: number; focalY: number };
  scenes: FeaturedScene[];
}

/** A story from a `username/slug` setting (Live only, unless `drafts`). */
async function storyAt(link: string | undefined, drafts = false) {
  const [username, slug] = (link ?? "").trim().replace(/^\//, "").split("/");
  if (!username || !slug) return null;
  const story = await getStoryByLink(username.toLowerCase(), slug).catch(
    () => null
  );
  if (!story || (!drafts && story.status !== "published")) return null;
  return { story, href: `/${username.toLowerCase()}/${slug}` };
}

/**
 * The example story (DESIGN-SYSTEM.md → Landing), from FEATURED_STORY
 * (`username/slug`), only while it's Live; null otherwise (the pages then
 * show their quiet fallbacks). Its first scenes with words, for the phone,
 * each played as `PLAYS` says, whatever the story's own mode and pace.
 */
export async function getFeaturedStory(): Promise<FeaturedStory | null> {
  return featuredFrom(process.env.FEATURED_STORY || DEFAULT_FEATURED);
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
 * What the landing page's phone plays: PHONE_STORY (`username/slug`), a
 * short story made for it (one photo and one line per scene), or the
 * example story when that isn't set. It may stay a draft: the phone is its
 * only audience, and only the site's owner sets PHONE_STORY. Its edits
 * show on the landing page straight away.
 */
export async function getPhoneStory(
  featured: FeaturedStory | null
): Promise<FeaturedStory | null> {
  return (await featuredFrom(process.env.PHONE_STORY, true)) ?? featured;
}

async function featuredFrom(
  link: string | undefined,
  drafts = false
): Promise<FeaturedStory | null> {
  const found = await storyAt(link, drafts);
  if (!found) return null;
  const { story, href } = found;

  const scenes = story.scenes
    .filter(
      (s) => sceneKind(s) === "scene" && s.beats.some((b) => b.text.trim())
    )
    .slice(0, PHONE_SCENES)
    .map((s, i): FeaturedScene => {
      const media = getMedia(story, s.mediaId);
      const play = PLAYS[i % PLAYS.length];
      return {
        storagePath: media.storagePath,
        focalX: media.focal.x,
        focalY: media.focal.y,
        play,
        lines: s.beats
          .slice(0, PHONE_LINES[play])
          .map((b) => b.text)
          .filter((t) => t.trim()),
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
  const cover = getMedia(story, story.coverMediaId);
  return {
    href,
    title: story.title,
    byline: story.byline,
    beatFont: story.settings.beatFont,
    scored: storySongs(story).length > 0,
    cover: {
      storagePath: cover.storagePath,
      focalX: cover.focal.x,
      focalY: cover.focal.y,
    },
    scenes,
  };
}
