import { cache } from "react";
import { getMovedLink, getStoryByLinkCached } from "@/lib/story/db";

/**
 * The story an embed shows: Live only, never a draft, even for its owner,
 * so what's embedded is what anyone can read. Usernames are stored
 * lowercase, so /embed/Jarric/… finds jarric. A story without a usable
 * cover photo (none at all, or its media row gone) counts as not found:
 * the cover player and the readers' title page both need one, and a
 * missing one would be an error page inside the other site's frame.
 */
export const liveStory = cache(async (username: string, slug: string) => {
  let story = await getStoryByLinkCached(username.toLowerCase(), slug);
  if (!story) {
    // It may have moved to another writer's address: show it from there.
    const moved = await getMovedLink(username.toLowerCase(), slug);
    if (moved) story = await getStoryByLinkCached(moved.username, moved.slug);
  }
  if (story?.status !== "published") return null;
  const hasCover = story.media.some((m) => m.id === story.coverMediaId);
  // And a scene to read (a Live story keeps one; this is a safeguard).
  return hasCover && story.scenes.length ? story : null;
});
