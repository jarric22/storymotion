import { getImageProps, type ImageProps } from "next/image";
import { isLocalPhoto, mediaUrl } from "./media";
import type { Media } from "./types";

/**
 * How wide a scene photo shows, for the browser to pick its file. Photos
 * fill the screen: a wide screen by its width, a tall one (a phone) by its
 * height, the photo then as wide as its shape makes it (a little more for
 * the drift's zoom), far wider than the screen for a landscape photo.
 * Phones at 3× get the file for 2×: hard to tell apart, and far smaller.
 */
export function scenePhotoSizes(media: Pick<Media, "width" | "height">) {
  const aspect = media.height ? media.width / media.height : 1;
  // Narrower than a tall screen (rare): it fills by width there too.
  if (aspect < 0.45) return "100vw";
  const vh = Math.ceil(aspect * 112);
  return `(orientation: portrait) and (min-resolution: 2.5dppx) ${Math.ceil((vh * 2) / 3)}vh, (orientation: portrait) ${vh}vh, 100vw`;
}
/** Must be listed in `images.qualities` in next.config.ts. */
export const SCENE_PHOTO_QUALITY = 75;

/**
 * The props a scene photo is rendered with. Preloading uses the same ones, so
 * the browser fetches the exact file the stage will show.
 */
export function scenePhotoProps(media: Media) {
  return {
    src: mediaUrl(media.storagePath),
    alt: media.alt,
    fill: true,
    sizes: scenePhotoSizes(media),
    quality: SCENE_PHOTO_QUALITY,
    // A photo on the device has no server copy to optimise.
    unoptimized: isLocalPhoto(media.storagePath),
  } satisfies ImageProps;
}

const cache = new Map<string, Promise<void>>();

/**
 * Download and decode a scene photo before it's needed, so a dissolve never
 * starts on a photo that isn't ready. Safe to call repeatedly. Resolves even
 * if the photo fails, so a broken photo can't stall the story.
 */
export function preloadPhoto(media: Media): Promise<void> {
  if (typeof window === "undefined" || media.kind !== "image") {
    return Promise.resolve();
  }
  const { props } = getImageProps(scenePhotoProps(media));
  const key = props.srcSet ?? props.src;
  const existing = cache.get(key);
  if (existing) return existing;

  const img = new window.Image();
  if (props.sizes) img.sizes = props.sizes;
  if (props.srcSet) img.srcset = props.srcSet;
  img.src = props.src;
  const ready = img.decode().catch(() => {
    cache.delete(key);
  });
  cache.set(key, ready);
  return ready;
}
