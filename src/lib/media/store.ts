import "server-only";
import sharp from "sharp";
import { createAdminClient } from "@/lib/supabase/admin";

const BUCKET = "media";

/**
 * The longest side a stored photo keeps (the device resizes first too).
 * Plenty for phones and laptops: readers get per-screen sizes from Next.js
 * image optimisation, never this file. ~300–700 KB a photo, which keeps the
 * free tier's 1 GB good for a few thousand photos.
 */
export const PHOTO_MAX_PX = 2048;
/** Cover art for the soundtrack page, shown at most 160px (×3 for sharp screens). */
const ARTWORK_PX = 600;

/** Where a story's own files live in the `media` bucket. */
export const storyFolder = (storyId: string) => `stories/${storyId}`;

/**
 * A photo ready to store: upright (from its orientation tag), at most
 * `PHOTO_MAX_PX` on its long side, as a JPEG with every bit of metadata
 * stripped, so a phone photo never carries its GPS location into a story.
 * Throws if the bytes aren't an image sharp can read.
 */
export async function preparePhoto(input: Buffer) {
  const { data, info } = await sharp(input, { failOn: "error" })
    .rotate()
    .resize(PHOTO_MAX_PX, PHOTO_MAX_PX, {
      fit: "inside",
      withoutEnlargement: true,
    })
    .jpeg({ quality: 80, mozjpeg: true })
    .toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}

/** Cover art as a square-ish JPEG for the soundtrack page. */
export async function prepareArtwork(input: Buffer) {
  return sharp(input, { failOn: "error" })
    .resize(ARTWORK_PX, ARTWORK_PX, { fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: 85, mozjpeg: true })
    .toBuffer();
}

/** Write a JPEG to the bucket. Never overwrites. */
export async function storeJpeg(path: string, data: Buffer): Promise<boolean> {
  const { error } = await createAdminClient()
    .storage.from(BUCKET)
    .upload(path, data, {
      contentType: "image/jpeg",
      upsert: false,
      // A path is never reused (new name each time), so its file never
      // changes: browsers and the image optimizer may keep it a year.
      cacheControl: "31536000",
    });
  return !error;
}

/** Remove files from the bucket (e.g. after a step failed, or a delete). */
export async function removeFile(...paths: string[]): Promise<void> {
  if (paths.length)
    await createAdminClient().storage.from(BUCKET).remove(paths);
}

/**
 * Remove every file in a story's own folder (`stories/<id>/`): its photos
 * and cover art, when the story is deleted. Files anywhere else (seed
 * photos) are never touched. Lists and removes in pages, so a large story
 * goes whole.
 */
export async function removeStoryFolder(storyId: string): Promise<void> {
  const storage = createAdminClient().storage.from(BUCKET);
  const folder = storyFolder(storyId);
  for (;;) {
    const { data, error } = await storage.list(folder, { limit: 100 });
    if (error || !data?.length) return;
    const paths = data
      .filter((item) => item.id !== null)
      .map((item) => `${folder}/${item.name}`);
    if (!paths.length) return;
    const { data: removed, error: removeError } = await storage.remove(paths);
    // Stop when a pass removes nothing, so a file that won't go can't keep
    // the delete waiting.
    if (removeError || !removed?.length) return;
  }
}

/** Cover art younger than this may belong to a song found but not saved yet. */
const ARTWORK_GRACE_MS = 60 * 60 * 1000;

/**
 * After a save changed the story's songs, remove the cover art no song page
 * uses any more: art the songs used before the save (`previous`), and any
 * other copy older than an hour (from songs found but never kept). Never
 * the art in `keep`, the songs in use now.
 */
export async function removeOldArtwork(
  storyId: string,
  keep: string[],
  previous: string[]
) {
  const folder = storyFolder(storyId);
  const { data } = await createAdminClient()
    .storage.from(BUCKET)
    .list(folder, { search: "soundtrack-", limit: 100 });
  const cutoff = Date.now() - ARTWORK_GRACE_MS;
  const old = (data ?? [])
    .filter((file) => file.name.startsWith("soundtrack-"))
    .map((file) => ({
      path: `${folder}/${file.name}`,
      created: Date.parse(file.created_at ?? ""),
    }))
    .filter(
      ({ path, created }) =>
        !keep.includes(path) && (previous.includes(path) || created < cutoff)
    )
    .map(({ path }) => path);
  await removeFile(...old);
}
