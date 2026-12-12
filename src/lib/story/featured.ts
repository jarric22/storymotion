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
} from "./types";

/** The example story: `username/slug`, Live, shown on the landing page and
 * beside sign in. */
const DEFAULT_FEATURED = "jarric/baseball-love-letter2";
/** The phone plays at most this many scenes. */
const PHONE_SCENES = 8;

/** One scene for the landing page's phone: its photo and first line. */
export interface FeaturedScene {
  storagePath: string;
  focalX: number;
  focalY: number;
  line: string;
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
 * show their quiet fallbacks). Its first scenes with words, for the phone.
 */
export async function getFeaturedStory(): Promise<FeaturedStory | null> {
  return featuredFrom(process.env.FEATURED_STORY || DEFAULT_FEATURED);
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
    .filter((s) => sceneKind(s) === "scene" && s.beats.length > 0)
    .slice(0, PHONE_SCENES)
    .map((s) => {
      const media = getMedia(story, s.mediaId);
      return {
        storagePath: media.storagePath,
        focalX: media.focal.x,
        focalY: media.focal.y,
        line: s.beats[0].text,
        position: sceneTextPosition(story, s),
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
