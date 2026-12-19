import { SUPABASE_URL } from "@/lib/supabase/env";
import type { Media, Story } from "./types";

const BUCKET = "media";

/**
 * Public URL for a file in the Supabase `media` bucket. A `blob:` URL (a
 * photo still on the device, e.g. previewed before an import) is its own.
 */
export function mediaUrl(storagePath: string): string {
  if (isLocalPhoto(storagePath)) return storagePath;
  return `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${storagePath}`;
}

/** A photo still on the device (a `blob:` URL), not yet uploaded. */
export function isLocalPhoto(path: string): boolean {
  return path.startsWith("blob:");
}

/**
 * A story's cover photo. Readers, the share images and the editor's Story
 * view only see a story with one (a Live story always has a cover; a draft
 * with no photos yet shows the editor's empty state instead), so a missing
 * cover is a bug, and throws like a missing scene photo.
 */
export function getCover(story: Story): Media {
  if (!story.coverMediaId) {
    throw new Error(`Story "${story.slug}" has no cover yet`);
  }
  return getMedia(story, story.coverMediaId);
}

/** Look up a story's media by id. Throws if a scene points at missing media. */
export function getMedia(story: Story, mediaId: string): Media {
  const media = story.media.find((m) => m.id === mediaId);
  if (!media) {
    throw new Error(`Story "${story.slug}" has no media with id "${mediaId}"`);
  }
  return media;
}
