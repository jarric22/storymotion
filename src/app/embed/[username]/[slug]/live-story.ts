import { cache } from "react";
import { getStoryByLink } from "@/lib/story/db";

/**
 * The story an embed shows: Live only, never a draft, even for its owner,
 * so what's embedded is what anyone can read. Usernames are stored
 * lowercase, so /embed/Jarric/… finds jarric.
 */
export const liveStory = cache(async (username: string, slug: string) => {
  const story = await getStoryByLink(username.toLowerCase(), slug);
  return story?.status === "published" ? story : null;
});
