import { SUPABASE_URL } from "@/lib/supabase/env";
import type { Media, Story } from "./types";

const BUCKET = "media";

/** Public URL for a file in the Supabase `media` bucket. */
export function mediaUrl(storagePath: string): string {
  return `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${storagePath}`;
}

/** Look up a story's media by id. Throws if a scene points at missing media. */
export function getMedia(story: Story, mediaId: string): Media {
  const media = story.media.find((m) => m.id === mediaId);
  if (!media) {
    throw new Error(`Story "${story.slug}" has no media with id "${mediaId}"`);
  }
  return media;
}
