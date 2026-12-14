import "server-only";
import sharp from "sharp";
import { fetchRemote } from "./remote";

/** A photo up to this size, as it comes from the host. */
const MAX_REMOTE_PHOTO_BYTES = 25 * 1024 * 1024;
/** A photo goes back as it is under this size (replies stay under the
 * platform's 4.5 MB limit), else shrunk. */
const PHOTO_AS_IS_BYTES = 3.5 * 1024 * 1024;
const PHOTO_MAX_PX = 2048;

/** Riff's public photo storage for this environment (`RIFF_PHOTOS_URL`),
 * where a Riff piece's photos live. */
function isRiffPhoto(url: URL): boolean {
  const base = process.env.RIFF_PHOTOS_URL?.trim();
  if (!base) return false;
  try {
    const root = new URL(base.endsWith("/") ? base : `${base}/`);
    return (
      url.protocol === "https:" &&
      url.origin === root.origin &&
      url.pathname.startsWith(root.pathname)
    );
  } catch {
    return false;
  }
}

/** Where a linked photo may come from: Google's and Substack's photo
 * servers, and Riff's photo storage. */
export function isPhotoHost(url: URL): boolean {
  const host = url.hostname;
  return (
    isRiffPhoto(url) ||
    (host === "docs.google.com" &&
      url.pathname.startsWith("/docs-images-rt/")) ||
    host.endsWith(".googleusercontent.com") ||
    host === "substackcdn.com" ||
    (host.endsWith(".s3.amazonaws.com") &&
      (host.startsWith("substack-post-media.") ||
        host.startsWith("bucketeer-")))
  );
}

/**
 * One linked photo's bytes, for the import (nothing is stored: it goes
 * through Photo Check and the upload like a camera-roll photo). A JPEG,
 * PNG or WebP that's small enough comes back as it is; anything else is
 * turned upright and shrunk to 2048px, as a high-quality JPEG. Null when
 * the address isn't a photo host, or the photo can't be had.
 */
export async function loadPhoto(
  link: string
): Promise<{ bytes: Buffer; type: string } | null> {
  let url: URL;
  try {
    url = new URL(link);
  } catch {
    return null;
  }
  if (!isPhotoHost(url)) return null;
  const result = await fetchRemote(url, {
    allow: isPhotoHost,
    maxBytes: MAX_REMOTE_PHOTO_BYTES,
    timeoutMs: 15_000,
    accept: "image/*",
  });
  if (!result.ok || !result.type.startsWith("image/")) return null;
  try {
    const meta = await sharp(result.bytes).metadata();
    const type = result.type.split(";")[0].trim();
    if (
      ["image/jpeg", "image/png", "image/webp"].includes(type) &&
      result.bytes.length <= PHOTO_AS_IS_BYTES &&
      Math.max(meta.width ?? 0, meta.height ?? 0) <= PHOTO_MAX_PX
    ) {
      return { bytes: result.bytes, type };
    }
    const shrunk = await sharp(result.bytes, { failOn: "error" })
      .rotate()
      .resize(PHOTO_MAX_PX, PHOTO_MAX_PX, {
        fit: "inside",
        withoutEnlargement: true,
      })
      .jpeg({ quality: 92, mozjpeg: true })
      .toBuffer();
    return { bytes: shrunk, type: "image/jpeg" };
  } catch {
    return null;
  }
}
