import { getImageProps, type ImageProps } from "next/image";
import { isLocalPhoto, mediaUrl } from "./media";
import type { Media } from "./types";

/** Scene photos fill the screen, so the browser picks a file for the viewport. */
export const SCENE_PHOTO_SIZES = "100vw";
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
    sizes: SCENE_PHOTO_SIZES,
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
