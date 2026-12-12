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
  /** Its paragraph was deleted, so it moved to the next one: worth a look. */
  moved?: boolean;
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

/** A paragraph's words, lower case, for comparing two versions of it. */
const wordsOf = (text: string) =>
  new Set(text.toLowerCase().match(/[\p{L}\p{N}']+/gu) ?? []);

/** How alike two paragraphs are: shared words over all their words. */
function likeness(a: string, b: string): number {
  const x = wordsOf(a);
  const y = wordsOf(b);
  if (!x.size && !y.size) return 1;
  let shared = 0;
  for (const w of x) if (y.has(w)) shared++;
  return shared / (x.size + y.size - shared);
}

/** At least this alike, an unmatched paragraph is the same one, edited. */
const EDITED = 0.4;

/**
 * Where each old paragraph went in the new text (its new index), or null
 * when it was deleted. Unchanged paragraphs line up first (the longest run
 * in order, as a diff does); between them, an old paragraph matches the
 * next new one that's alike enough (`EDITED`): the same paragraph, edited.
 */
export function alignParagraphs(
  before: string[],
  after: string[]
): (number | null)[] {
  const n = before.length;
  const m = after.length;
  // Longest common subsequence of identical paragraphs.
  const lcs = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      lcs[i][j] =
        before[i] === after[j]
          ? lcs[i + 1][j + 1] + 1
          : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
    }
  }
  const map: (number | null)[] = new Array(n).fill(null);
  const anchors: [number, number][] = [];
  for (let i = 0, j = 0; i < n && j < m;) {
    if (before[i] === after[j]) {
      map[i] = j;
      anchors.push([i, j]);
      i++;
      j++;
    } else if (lcs[i + 1][j] >= lcs[i][j + 1]) i++;
    else j++;
  }
  // Between anchors: edited paragraphs, matched in order by likeness.
  anchors.push([n, m]);
  let [fromI, fromJ] = [0, 0];
  for (const [toI, toJ] of anchors) {
    let j = fromJ;
    for (let i = fromI; i < toI; i++) {
      for (let k = j; k < toJ; k++) {
        if (likeness(before[i], after[k]) >= EDITED) {
          map[i] = k;
          j = k + 1;
          break;
        }
      }
    }
    [fromI, fromJ] = [toI + 1, toJ + 1];
  }
  return map;
}

/**
 * Placements after the words change: each photo stays before its
 * paragraph wherever that went (`alignParagraphs`). One whose paragraph was
 * deleted moves to the next that's left (or the end), marked `moved`.
 */
export function remapPlacements(
  placed: Placement[],
  before: ImportBlock[],
  after: ImportBlock[]
): Placement[] {
  const text = (b: ImportBlock) => (b.kind === "text" ? b.text : "");
  const map = alignParagraphs(before.map(text), after.map(text));
  return placed.map((p) => {
    if (p.gap >= before.length) return { ...p, gap: after.length };
    for (let i = p.gap; i < before.length; i++) {
      const to = map[i];
      if (to !== null && to !== undefined) {
        return { ...p, gap: to, moved: p.moved || i !== p.gap };
      }
    }
    return { ...p, gap: after.length, moved: true };
  });
}
