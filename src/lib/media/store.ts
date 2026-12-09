import "server-only";
import sharp from "sharp";
import { createAdminClient } from "@/lib/supabase/admin";

const BUCKET = "media";

/** The longest side a stored photo keeps (the device resizes first too). */
export const PHOTO_MAX_PX = 2560;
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
    .jpeg({ quality: 82, mozjpeg: true })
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
    .upload(path, data, { contentType: "image/jpeg", upsert: false });
  return !error;
}

/** Remove a file written by a step that then failed. */
export async function removeFile(path: string): Promise<void> {
  await createAdminClient().storage.from(BUCKET).remove([path]);
}
