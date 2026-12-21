import { getImageProps } from "next/image";
import { mediaUrl } from "@/lib/story/media";
import { SCENE_PHOTO_QUALITY } from "@/lib/story/preload";
import type { Media } from "@/lib/story/types";
import type { PhotoSource } from "./frame";
import { REEL } from "./geometry";

/** The largest file asked for: plenty for 1080 × 1920 with the drift's
 * zoom, and a phone holds a few at once comfortably. */
const MAX_WIDTH = 2048;

/** The tiny copy for Scroll's fill, stretched and smoothed: a blur. */
const FILL_WIDTH = 24;

/**
 * The file for a photo filling the reel's frame (with room for the drift
 * and Scroll's taller layers), from the site's own image service, so the
 * canvas may read it.
 */
function photoSrc(media: Media): string {
  const aspect = media.width && media.height ? media.width / media.height : 1;
  const tall = REEL.height * REEL.scale * 1.12;
  const need = Math.max(REEL.width * REEL.scale * 1.12, tall * aspect);
  const { props } = getImageProps({
    src: mediaUrl(media.storagePath),
    alt: "",
    fill: true,
    sizes: `${Math.ceil(need)}px`,
    quality: SCENE_PHOTO_QUALITY,
  });
  const candidates = (props.srcSet ?? "")
    .split(", ")
    .map((entry) => {
      const [url, w] = entry.trim().split(" ");
      return { url, w: parseInt(w, 10) };
    })
    .filter((c) => c.url && c.w);
  const fits = candidates.filter((c) => c.w <= MAX_WIDTH);
  const pick =
    fits.find((c) => c.w >= need) ?? fits[fits.length - 1] ?? candidates[0];
  return pick?.url ?? props.src;
}

/**
 * The story's photos for the canvas, loaded as they're needed and let go
 * once they're behind, so a long story never holds every photo at once.
 */
export class ReelPhotos implements PhotoSource {
  private readonly loaded = new Map<string, HTMLImageElement>();
  private readonly fills = new Map<string, HTMLCanvasElement>();
  private readonly loading = new Map<string, Promise<void>>();
  /** Photos that wouldn't load: skipped from then on. */
  private readonly failed = new Set<string>();

  constructor(private readonly media: Media[]) {}

  photo(mediaId: string) {
    return this.loaded.get(mediaId) ?? null;
  }

  fill(mediaId: string) {
    const known = this.fills.get(mediaId);
    if (known) return known;
    const image = this.loaded.get(mediaId);
    if (!image) return null;
    const canvas = document.createElement("canvas");
    canvas.width = FILL_WIDTH;
    canvas.height = Math.max(
      1,
      Math.round((FILL_WIDTH * image.naturalHeight) / image.naturalWidth)
    );
    canvas
      .getContext("2d")
      ?.drawImage(image, 0, 0, canvas.width, canvas.height);
    this.fills.set(mediaId, canvas);
    return canvas;
  }

  /** Have these photos ready (a broken one is skipped: the frame shows
   * what's under it rather than stall). */
  async ready(mediaIds: Iterable<string>): Promise<void> {
    await Promise.all([...new Set(mediaIds)].map((id) => this.load(id)));
  }

  /** Let go of every photo but these. */
  keepOnly(mediaIds: Iterable<string>) {
    const keep = new Set(mediaIds);
    for (const id of [...this.loaded.keys()]) {
      if (keep.has(id)) continue;
      this.loaded.delete(id);
      this.fills.delete(id);
      this.loading.delete(id);
    }
  }

  private load(mediaId: string): Promise<void> {
    const pending = this.loading.get(mediaId);
    if (pending) return pending;
    if (this.failed.has(mediaId)) return Promise.resolve();
    const media = this.media.find((m) => m.id === mediaId);
    if (!media || media.kind !== "image") return Promise.resolve();
    const image = new Image();
    image.decoding = "async";
    image.src = photoSrc(media);
    const done = image
      .decode()
      .then(() => {
        this.loaded.set(mediaId, image);
      })
      .catch(() => {
        // Not asked for again: every frame would wait on it.
        this.loading.delete(mediaId);
        this.failed.add(mediaId);
      });
    this.loading.set(mediaId, done);
    return done;
  }
}
