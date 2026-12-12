import type { ImportBlock } from "./scenes";
import type { ImportPhoto } from "./source";

/**
 * A photo placed among Start from scratch's words: it starts a scene just
 * before beat `gap` (0: the first scene; the beat count: after the last
 * beat, a photo-only scene). Photos at the same gap play in list order.
 */
export interface Placement {
  photo: ImportPhoto;
  gap: number;
}

/**
 * Start from scratch as the import parser's source: the words with the
 * placed photos among them, read with words after each photo ("after"
 * pairing), so each photo's scene holds the beats up to the next photo.
 * - No words: every photo is a scene of its own, in the order picked.
 * - One photo: it holds every word.
 * - Otherwise the writer's placements; photos still in the tray are
 *   `extras` (added to the story in no scene).
 * `photos` is in story order (what the blocks' `photo` indexes point at).
 */
export function scratchLayout(
  all: ImportPhoto[],
  words: ImportBlock[],
  placed: Placement[]
): { blocks: ImportBlock[]; photos: ImportPhoto[]; extras: ImportPhoto[] } {
  const effective: Placement[] = !words.length
    ? all.map((photo) => ({ photo, gap: 0 }))
    : all.length === 1
      ? [{ photo: all[0], gap: 0 }]
      : placed
          .filter((p) => all.includes(p.photo))
          .map((p) => ({ ...p, gap: Math.min(p.gap, words.length) }));
  // Story order: by gap, ties in list order (a stable sort).
  const ordered = [...effective].sort((a, b) => a.gap - b.gap);
  const photos = ordered.map((p) => p.photo);
  const blocks: ImportBlock[] = [];
  for (let gap = 0; gap <= words.length; gap++) {
    ordered.forEach((p, index) => {
      if (p.gap === gap) blocks.push({ kind: "photo", photo: index });
    });
    if (gap < words.length) blocks.push(words[gap]);
  }
  const extras = all.filter((photo) => !photos.includes(photo));
  return { blocks, photos, extras };
}
