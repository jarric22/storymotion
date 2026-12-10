/**
 * The import pipeline's one parser (PRD.md → Import pipeline): a document as
 * ordered blocks (paragraphs, headings, photos) into scenes and beats. Every
 * importer (Word now; paste, Google Docs and Substack later) feeds it.
 */

/** A piece of the document, in reading order. */
export type ImportBlock =
  | { kind: "text"; text: string; heading: boolean; title?: boolean }
  | { kind: "photo"; photo: number };

export interface ImportBeat {
  text: string;
  heading: boolean;
}

export interface ImportScene {
  /** Which of the document's photos (by order) the scene sits on. */
  photo: number;
  beats: ImportBeat[];
}

/**
 * Which words go with a photo: the ones before it (everything since the
 * previous photo; words after the last photo join the last scene), or the
 * ones after it (words before the first photo join the first scene).
 */
export type Pairing = "before" | "after";

/**
 * Scenes from the blocks: one per photo, with its words as beats (one
 * paragraph, one beat). No photos: one scene on photo 0, which the writer
 * provides, with all the words.
 */
export function pairScenes(
  blocks: ImportBlock[],
  pairing: Pairing
): ImportScene[] {
  const groups: { photo: number | null; beats: ImportBeat[] }[] = [];
  let words: ImportBeat[] = [];

  for (const block of blocks) {
    if (block.kind === "text") {
      if (block.title) continue;
      words.push({ text: block.text, heading: block.heading });
      continue;
    }
    if (pairing === "before") {
      groups.push({ photo: block.photo, beats: words });
    } else {
      // The words so far belong to the previous photo (or, before the
      // first photo, to the first one).
      if (groups.length) groups[groups.length - 1].beats.push(...words);
      groups.push({
        photo: block.photo,
        beats: groups.length ? [] : words,
      });
    }
    words = [];
  }

  if (!groups.length) return [{ photo: 0, beats: words }];
  groups[groups.length - 1].beats.push(...words);
  return groups.map((g) => ({ photo: g.photo ?? 0, beats: g.beats }));
}

/** The document's title: a Title paragraph (or a leading Heading 1), else the file's name. */
export function importTitle(blocks: ImportBlock[], fileName: string): string {
  const title = blocks.find((b) => b.kind === "text" && b.title);
  if (title?.kind === "text") return title.text.trim();
  return (
    fileName
      .replace(/\.[^.]+$/, "")
      .replace(/[_-]+/g, " ")
      .trim() || "Untitled"
  );
}

/** Words in a paragraph. */
function wordCount(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

/**
 * Slide or Scroll, from the writing itself: short paragraphs read well a
 * beat at a time (Slide); long ones flow better as an essay (Scroll).
 */
export function suggestMode(blocks: ImportBlock[]): "slide" | "scroll" {
  const counts = blocks
    .filter(
      (b): b is Extract<ImportBlock, { kind: "text" }> =>
        b.kind === "text" && !b.heading && !b.title
    )
    .map((b) => wordCount(b.text))
    .sort((a, b) => a - b);
  if (!counts.length) return "slide";
  const median = counts[Math.floor(counts.length / 2)];
  return median <= 40 ? "slide" : "scroll";
}
