import type { ImportPhoto } from "./source";
import type { ImportBeat, ImportScene } from "./scenes";

/**
 * A scene in the story's order, as the import holds it: one of the
 * document's photos (its words come from the document and the Before ·
 * After choice; perhaps swapped for its original), or a photo the writer
 * added when the document had none (a breather).
 */
export type PhotoEntry =
  | { key: string; kind: "doc"; index: number; original?: ImportPhoto }
  | { key: string; kind: "added"; photo: ImportPhoto };

/**
 * A document photo the writer removed: its words join another scene
 * (`into`, the scene before it when it was removed, or after when it was
 * first), and go wherever that scene goes.
 */
export interface Removed {
  key: string;
  index: number;
  into: string;
}

/** A scene ready to show or import: its photo and its words. */
export interface PlannedScene {
  entry: PhotoEntry;
  photo: ImportPhoto;
  beats: ImportBeat[];
}

/**
 * Is a photo small: soft full screen on phones *and* desktops? A phone
 * (tall) fills by the photo's height, a desktop (wide) by its width, so a
 * photo shaped against one screen is cropped and stretched there: that's
 * its shape, not a compressed copy, and no swap fixes it. A photo soft on
 * both is short of pixels every way (a document's compressed copy): the
 * kind an original fixes.
 * - Fine on a phone: about 1350px tall and 625px wide (a 390 × 844 screen
 *   at twice the pixels, stretched at most a quarter).
 * - Fine on a desktop: about 1280px wide and 800px tall.
 */
export function isSmall(photo: { width: number; height: number }): boolean {
  const phone = photo.height >= 1350 && photo.width >= 625;
  const desktop = photo.width >= 1280 && photo.height >= 800;
  return !phone && !desktop;
}

/** A first photo smaller than this on its long side is too small even for
 * a cover the writer chose: another one stands in. */
const COVER_MIN_PX = 800;

/**
 * Which scene's photo makes the cover, when the source has none of its own:
 * the first, as the writer opened with it, even if it may look soft (the
 * script marks it, and dropping its original fixes it). Only when it's far
 * too small (under 800px on its long side) does another stand in: the first
 * sharp landscape one (the title page shows on desktops too), else the
 * first sharp one, else the first after all.
 */
export function coverAt(planned: { photo: ImportPhoto }[]): number {
  const first = planned[0]?.photo;
  if (!first || Math.max(first.width, first.height) >= COVER_MIN_PX) return 0;
  const landscape = planned.findIndex(
    ({ photo }) => !isSmall(photo) && photo.width > photo.height
  );
  if (landscape >= 0) return landscape;
  const sharp = planned.findIndex(({ photo }) => !isSmall(photo));
  return Math.max(0, sharp);
}

export const longSide = (photo: ImportPhoto) =>
  Math.max(photo.width, photo.height);

/** The photo an entry will upload: the original when there is one. */
export function entryPhoto(
  entry: PhotoEntry,
  docPhotos: ImportPhoto[]
): ImportPhoto {
  if (entry.kind === "added") return entry.photo;
  return entry.original ?? docPhotos[entry.index];
}

/**
 * The story's scenes, in the writer's order, with their words. The rules,
 * in order:
 * 1. A document photo has the words the pairing gives it (`scenes`).
 * 2. A removed photo's words join the scene it was folded into (following
 *    on if that one was removed too).
 * Each scene's words stay in document order.
 */
export function planScenes(
  entries: PhotoEntry[],
  removed: Removed[],
  scenes: ImportScene[],
  docPhotos: ImportPhoto[]
): PlannedScene[] {
  if (!entries.length) return [];
  const byPhoto = (index: number) =>
    scenes.filter((s) => s.photo === index).flatMap((s) => s.beats);
  const beats = new Map<string, ImportBeat[]>(
    entries.map((e) => [e.key, e.kind === "doc" ? byPhoto(e.index) : []])
  );

  // A removed photo's words: to its scene, or on along the chain.
  const removedByKey = new Map(removed.map((r) => [r.key, r]));
  const home = (key: string): string => {
    const seen = new Set<string>();
    let at = key;
    while (!beats.has(at)) {
      const next = removedByKey.get(at);
      if (!next || seen.has(at)) return entries[0].key;
      seen.add(at);
      at = next.into;
    }
    return at;
  };
  for (const r of removed) {
    beats.get(home(r.into))!.push(...byPhoto(r.index));
  }

  return entries.map((entry) => ({
    entry,
    photo: entryPhoto(entry, docPhotos),
    beats: [...beats.get(entry.key)!].sort((a, b) => a.at - b.at),
  }));
}

/** The document's photos, each a scene in its own place. */
export function docEntries(count: number): PhotoEntry[] {
  return Array.from({ length: count }, (_, index) => ({
    key: `doc-${index}`,
    kind: "doc" as const,
    index,
  }));
}

/** Photos the writer added, as photo-only scenes. */
export function addedEntries(photos: ImportPhoto[]): PhotoEntry[] {
  return photos.map((photo) => ({
    key: `added-${crypto.randomUUID()}`,
    kind: "added" as const,
    photo,
  }));
}
