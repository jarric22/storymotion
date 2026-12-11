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
  /** Where it is in the document (its block's index): beats keep their
   * document order, and a beat moved by hand is known by it. */
  at: number;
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

  for (const [at, block] of blocks.entries()) {
    if (block.kind === "text") {
      if (block.title) continue;
      words.push({ text: block.text, heading: block.heading, at });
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
export function wordCount(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

/** At least this many words (and not a heading) reads as the writing itself. */
export const PROSE_WORDS = 12;
/** Front matter is a few short lines: up to this many words each… */
const FRONT_WORDS = 8;
/** …and only this many lines are looked at before the writing must start. */
const FRONT_LINES = 4;

const MONTH =
  "(jan(uary)?|feb(ruary)?|mar(ch)?|apr(il)?|may|june?|july?|aug(ust)?|sep(t(ember)?)?|oct(ober)?|nov(ember)?|dec(ember)?)";
/** A date: "March 14, 2024", "14 March", "3/14/24", "2024-03-14", "Spring 1998", "1998". */
const DATE = new RegExp(
  `^(${MONTH}\\.?\\s+\\d{1,2}(st|nd|rd|th)?,?(\\s+\\d{2,4})?|\\d{1,2}(st|nd|rd|th)?\\s+${MONTH}\\.?,?(\\s+\\d{2,4})?|${MONTH}\\.?,?\\s+\\d{4}|(spring|summer|fall|autumn|winter)\\s+\\d{4}|\\d{1,4}[/.-]\\d{1,2}[/.-]\\d{1,4}|\\d{4})$`,
  "i"
);
/** A part marker: "Chapter 1", "Part One", "IV.", "3". */
const MARKER =
  /^((chapter|part|book|section|act|prologue|epilogue|introduction|preface)\b.*|[ivxlc]+\.?|\d{1,3}\.?)$/i;

/** A line that reads as a date or a chapter marker, not writing. */
function isMarker(text: string): boolean {
  const t = text.trim();
  return DATE.test(t) || MARKER.test(t);
}

/** A short line with no sentence ending: a title, date or marker. */
function isFrontLine(text: string): boolean {
  const t = text.trim();
  if (t.includes("\n")) return false;
  if (isMarker(t)) return true;
  return wordCount(t) <= FRONT_WORDS && !/[.!?…:;,"”]$/.test(t);
}

/**
 * The document's opening lines (a title, a date, "Chapter 1") before its
 * first real paragraph: the first that isn't a date or marker becomes the
 * title when Word has no Title-styled one; the others become heading
 * beats, kept (a date is sometimes meant to be read) but not the story's
 * first paragraph. Only at the very top, and only when real writing
 * follows within a few lines, so a poem's short lines are left alone.
 */
export function markFrontMatter(blocks: ImportBlock[]): ImportBlock[] {
  const text = blocks
    .map((block, at) => ({ block, at }))
    .filter(
      (x): x is { block: Extract<ImportBlock, { kind: "text" }>; at: number } =>
        x.block.kind === "text" && !x.block.title
    );
  const front: number[] = [];
  let found = false;
  for (const { block, at } of text.slice(0, FRONT_LINES + 1)) {
    if (!block.heading && !isFrontLine(block.text)) {
      found = true;
      break;
    }
    front.push(at);
  }
  if (!found || !front.length) return blocks;

  const hasTitle = blocks.some((b) => b.kind === "text" && b.title);
  const titleAt = hasTitle
    ? -1
    : (front.find((at) => {
        const b = blocks[at];
        return b.kind === "text" && !isMarker(b.text);
      }) ?? -1);
  return blocks.map((block, at) => {
    if (block.kind !== "text" || !front.includes(at)) return block;
    if (at === titleAt) return { ...block, heading: true, title: true };
    return { ...block, heading: true };
  });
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
