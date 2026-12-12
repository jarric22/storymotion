import "server-only";
import { getStoryByLink } from "./db";
import { getMedia } from "./media";
import { type Story, sceneKind, storySongs } from "./types";

/** The example story: `username/slug`, Live, shown on the landing page and
 * beside sign in. */
const DEFAULT_FEATURED = "jarric/baseball-love-letter2";
/** The phone plays this many of its scenes. */
const PHONE_SCENES = 5;

/** One scene for the landing page's phone: its photo and first line. */
export interface FeaturedScene {
  storagePath: string;
  focalX: number;
  focalY: number;
  line: string;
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

/**
 * The example story (DESIGN-SYSTEM.md → Landing), from FEATURED_STORY
 * (`username/slug`), only while it's Live; null otherwise (the pages then
 * show their quiet fallbacks). Its first scenes with words, for the phone.
 */
export async function getFeaturedStory(): Promise<FeaturedStory | null> {
  const [username, slug] = (process.env.FEATURED_STORY || DEFAULT_FEATURED)
    .trim()
    .replace(/^\//, "")
    .split("/");
  if (!username || !slug) return null;
  const story = await getStoryByLink(username.toLowerCase(), slug).catch(
    () => null
  );
  if (!story || story.status !== "published") return null;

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
      };
    });
  const cover = getMedia(story, story.coverMediaId);
  return {
    href: `/${username.toLowerCase()}/${slug}`,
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
