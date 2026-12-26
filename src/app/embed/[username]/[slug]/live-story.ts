import { cache } from "react";
import { getStoryByLinkCached } from "@/lib/story/db";
import { readWriter } from "@/lib/story/link";

/**
 * The story an embed shows: Live only, never a draft, even for its owner,
 * so what's embedded is what anyone can read. Usernames are stored
 * lowercase, so /embed/Jarric/… finds jarric. An embed's address has no "@"
 * (Riff builds it from its pieces' stories), but one with it works too. A story without a usable
 * cover photo (none at all, or its media row gone) counts as not found:
 * the cover player and the readers' title page both need one, and a
 * missing one would be an error page inside the other site's frame.
 */
export const liveStory = cache(async (username: string, slug: string) => {
  const story = await getStoryByLinkCached(readWriter(username).username, slug);
  if (story?.status !== "published") return null;
  const hasCover = story.media.some((m) => m.id === story.coverMediaId);
  // And a scene to read (a Live story keeps one; this is a safeguard).
  return hasCover && story.scenes.length ? story : null;
});
