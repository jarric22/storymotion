import type { ImportPhoto } from "./docx";
import type { ImportBeat, ImportScene } from "./scenes";

/**
 * A photo in the story's order, as the import's Photos step holds it: one
 * of the document's (with its words; perhaps swapped for its original), or
 * one the writer added (a photo-only scene they place themselves).
 */
export type PhotoEntry =
  | { key: string; kind: "doc"; index: number; original?: ImportPhoto }
  | { key: string; kind: "added"; photo: ImportPhoto };

/** Under this on its long side, a photo may look soft full screen on desktop. */
export const SHARP_PX = 1600;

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

/** An entry's words: its document photo's scene; none for an added photo. */
export function entryBeats(
  entry: PhotoEntry,
  scenes: ImportScene[]
): ImportBeat[] {
  if (entry.kind === "added") return [];
  return scenes
    .filter((scene) => scene.photo === entry.index)
    .flatMap((scene) => scene.beats);
}

/** The document's photos, each an entry in its own place. */
export function docEntries(count: number): PhotoEntry[] {
  return Array.from({ length: count }, (_, index) => ({
    key: `doc-${index}`,
    kind: "doc" as const,
    index,
  }));
}

/** Photos the writer added, as entries to place. */
export function addedEntries(photos: ImportPhoto[]): PhotoEntry[] {
  return photos.map((photo) => ({
    key: `added-${crypto.randomUUID()}`,
    kind: "added" as const,
    photo,
  }));
}
