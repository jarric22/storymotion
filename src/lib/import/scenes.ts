/**
 * The import pipeline's one parser (DESIGN-SYSTEM.md → New story): a document as
 * ordered blocks (paragraphs, headings, photos) into scenes and beats. Every
 * importer (Word now; paste, Google Docs and Substack later) feeds it.
 */

import { plainText } from "@/lib/story/inline";
import { band, GUESS } from "./guess";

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

/**
 * The story's title: a Title paragraph (or a leading Heading 1), else the
 * source's own name for it (a file's name as a title, a page's headline).
 */
export function importTitle(blocks: ImportBlock[], known: string): string {
  const title = blocks.find((b) => b.kind === "text" && b.title);
  // A title is plain words: no bold or italic markers.
  if (title?.kind === "text") return plainText(title.text).trim();
  return known.trim() || "Untitled";
}

/** Words in a paragraph. */
export function wordCount(text: string): number {
  return plainText(text).split(/\s+/).filter(Boolean).length;
}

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
  const t = plainText(text).trim();
  return DATE.test(t) || MARKER.test(t);
}

/** A short line with no sentence ending: a title, date or marker. */
function isFrontLine(text: string): boolean {
  const t = plainText(text).trim();
  if (t.includes("\n")) return false;
  if (isMarker(t)) return true;
  return wordCount(t) <= FRONT_WORDS && !/[.!?…:;,"”]$/.test(t);
}

/** A title's letters and digits only, for comparing two of them. */
const plain = (text: string) =>
  text
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");

/** A file's name as a title: no extension, separators as spaces. */
export function fileTitle(fileName: string): string {
  return fileName
    .replace(/\.[^.]+$/, "")
    .replace(/[_-]+/g, " ")
    .trim();
}

/**
 * The document's opening lines (a title, a date, "Chapter 1") before its
 * first real paragraph. Only at the very top, and only when real writing
 * follows within a few lines, so a poem's short lines are left alone.
 * - Dates and part markers become heading beats: kept (a date is sometimes
 *   meant to be read), but not the story's first paragraph.
 * - With no Title-styled line in Word, the first other line is the title
 *   (and leaves the words) only when something says so: it matches the
 *   source's name for it (the file's name, a page's headline), or a date or marker sits right next to it (the classic
 *   title block). Otherwise it stays an ordinary paragraph: a poem's first
 *   line is never lost, and the title falls back to the file's name.
 */
export function markFrontMatter(
  blocks: ImportBlock[],
  /** The source's own name for the story: a file's name as a title
   * (`fileTitle`), or a page's headline. */
  known: string
): ImportBlock[] {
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

  const line = (at: number) => {
    const b = blocks[at];
    return b.kind === "text" ? b.text : "";
  };
  const hasTitle = blocks.some((b) => b.kind === "text" && b.title);
  const candidate = front.find((at) => !isMarker(line(at)));
  let titleAt = -1;
  if (!hasTitle && candidate !== undefined) {
    const at = front.indexOf(candidate);
    const near = [front[at - 1], front[at + 1]];
    const matchesFile =
      plain(line(candidate)) !== "" && plain(line(candidate)) === plain(known);
    const titleBlock = near.some((n) => n !== undefined && isMarker(line(n)));
    if (matchesFile || titleBlock) titleAt = candidate;
  }

  return blocks.map((block, at) => {
    if (block.kind !== "text" || !front.includes(at)) return block;
    if (at === titleAt) return { ...block, heading: true, title: true };
    // Dates and markers read as headings; other lines keep their own style
    // (a Word heading stays one, a plain line stays a paragraph).
    return isMarker(block.text) ? { ...block, heading: true } : block;
  });
}

/**
 * Which side of a photo its words sit on, from the document's shape: one
 * that opens with a photo (before any writing; a title, a date or
 * "Chapter 1" above it doesn't count) puts its photos first, so its words
 * come after them; otherwise words come before (the common draft, and the
 * default).
 */
export function suggestPairing(blocks: ImportBlock[]): Pairing {
  const first = blocks.find(
    (b) => b.kind === "photo" || (!b.title && !b.heading)
  );
  return first?.kind === "photo" ? "after" : "before";
}

/** The import's guess at the pairing, and whether it's sure enough to skip
 * Text Match. */
export interface PairingGuess {
  pairing: Pairing;
  sure: boolean;
}

/**
 * How lopsided a pairing leaves the scenes: a photo with no words, or one
 * whose words come from two stretches of text (a photo sits between them
 * in the document). 0 is balanced: every photo has its own stretch. A
 * photo with no words beside another photo doesn't count: a run of photos
 * (a gallery) leaves one without words either way, so it says nothing
 * about the pairing.
 */
function lopsided(blocks: ImportBlock[], pairing: Pairing): number {
  const photoAt = blocks.flatMap((b, at) => (b.kind === "photo" ? [at] : []));
  const inRun = (at: number) =>
    blocks[at - 1]?.kind === "photo" || blocks[at + 1]?.kind === "photo";
  return pairScenes(blocks, pairing).reduce((score, scene) => {
    if (!scene.beats.length) {
      return score + (inRun(photoAt[scene.photo]) ? 0 : 1);
    }
    const first = scene.beats[0].at;
    const last = scene.beats[scene.beats.length - 1].at;
    const split = photoAt.some((at) => at > first && at < last);
    return score + (split ? 1 : 0);
  }, 0);
}

/**
 * The document's own shape, as votes (positive: words after their photos;
 * negative: before). How it opens (a photo first, before any writing, puts
 * its photos first) counts most; a heading right before a photo (the photo
 * starts that part, its words follow) counts once each.
 */
function shapeVotes(blocks: ImportBlock[]): number {
  const { openingVotes, headingVotes } = GUESS.pairing;
  let votes = suggestPairing(blocks) === "after" ? openingVotes : -openingVotes;
  blocks.forEach((b, at) => {
    if (b.kind === "text" && b.heading && !b.title) {
      if (blocks[at + 1]?.kind === "photo") votes += headingVotes;
    }
  });
  return votes;
}

/**
 * Whether words go before or after their photos, and how sure that is
 * (DESIGN-SYSTEM.md → New story → Text Match). The evidence, weighed:
 * - The two pairings make the same scenes (no words sit between two
 *   photos): sure, nothing to choose.
 * - How lopsided each leaves the scenes (`lopsided`): two or more apart is
 *   sure; one apart is sure when the document's shape agrees.
 * - Level: the document's shape (`shapeVotes`) decides, and is sure.
 * Otherwise (one apart, the shape disagreeing) the less lopsided one, and
 * Text Match shows. Captions are left out on purpose.
 */
export function guessPairing(blocks: ImportBlock[]): PairingGuess {
  const shape = suggestPairing(blocks);
  const same =
    JSON.stringify(pairScenes(blocks, "before")) ===
    JSON.stringify(pairScenes(blocks, "after"));
  if (same) return { pairing: shape, sure: true };
  const before = lopsided(blocks, "before");
  const after = lopsided(blocks, "after");
  const votes = shapeVotes(blocks);
  const byShape: Pairing = votes > 0 ? "after" : "before";
  if (before === after) return { pairing: byShape, sure: votes !== 0 };
  const better: Pairing = before < after ? "before" : "after";
  const margin = Math.abs(before - after);
  return {
    pairing: better,
    sure: margin >= GUESS.pairing.sureMargin || better === byShape,
  };
}

/** The import's guess at the mode, and how sure it is (sure, with
 * everything else ready: the import's intro offers just Start editing). */
export interface ModeGuess {
  mode: "slide" | "scroll";
  sure: boolean;
}

/** The typical paragraph's length, counting prose only (all of them when
 * there's no prose: a piece of short lines). */
function typicalWords(counts: number[]): number {
  const prose = counts.filter((n) => n >= GUESS.proseMinWords);
  const from = prose.length ? prose : counts;
  return from[Math.floor(from.length / 2)];
}

/**
 * Slide or Scroll from the writing and its photos (DESIGN-SYSTEM.md → New
 * story → Intro). Slide shows one paragraph at a time over a photo, so a
 * paragraph must fit a screen and every paragraph is a tap; Scroll is built
 * for a long read, but wants words around each photo for it to land.
 * - Sure Scroll, whatever else: a quarter of the paragraphs or more won't
 *   fit (over 100 words), over 100 taps, or a photo per 400 words or more.
 * - Otherwise each measure leans (+ Slide, - Scroll): the typical prose
 *   paragraph (`typicalWords`: 50 words or fewer +2, up to 60 +1, up to 80
 *   -1, over 80 -2), paragraphs that won't fit (over a tenth -1), taps (30
 *   or fewer +1, up to 50 0, up to 80 -1, more -2), length (800 words or
 *   fewer +1, up to 1,500 0, more -1) and words per photo (100 or fewer
 *   +1: dense photos want their moment; up to 200 0, more -1).
 * - A lean of 2 or more is sure. Level: past 50 taps Scroll, else Slide.
 * A long paragraph in Slide is never split for the writer: the editor
 * flags it as a long beat, and they choose.
 */
export function guessMode(
  blocks: ImportBlock[],
  /** How many photos, when they aren't among the blocks yet (Start from
   * scratch picks its photos before placing them; an import counts the
   * photos it ends with). */
  photoCount?: number
): ModeGuess {
  const text = blocks.filter(
    (b): b is Extract<ImportBlock, { kind: "text" }> =>
      b.kind === "text" && !b.title
  );
  const counts = text
    .filter((b) => !b.heading)
    .map((b) => wordCount(b.text))
    .sort((a, b) => a - b);
  if (!counts.length) return { mode: "slide", sure: false };
  const typical = typicalWords(counts);
  const taps = text.length;
  const words = counts.reduce((sum, n) => sum + n, 0);
  const photos = photoCount ?? blocks.filter((b) => b.kind === "photo").length;
  const perPhoto = words / Math.max(1, photos);
  const { sureScroll, lean: leans, sureLean, tieTaps } = GUESS.mode;
  const overflowing =
    counts.filter((n) => n > sureScroll.overflowWords).length / counts.length;

  // Sure Scroll: too long a paragraph for a screen, too many taps, or too
  // few photos.
  if (
    overflowing >= sureScroll.overflowShare ||
    taps > sureScroll.taps ||
    perPhoto >= sureScroll.wordsPerPhoto
  ) {
    return { mode: "scroll", sure: true };
  }
  const lean =
    band(typical, leans.typicalWords) +
    (overflowing > leans.overflowShare ? leans.overflowPoints : 0) +
    band(taps, leans.taps) +
    band(words, leans.words) +
    band(perPhoto, leans.wordsPerPhoto);
  if (lean === 0) {
    return { mode: taps > tieTaps ? "scroll" : "slide", sure: false };
  }
  return {
    mode: lean > 0 ? "slide" : "scroll",
    sure: Math.abs(lean) >= sureLean,
  };
}

/**
 * Slide's pace from the writing (DESIGN-SYSTEM.md → New story → Intro):
 * Typer when beats are short (one-liners type in a second and read as
 * they're written), Beat (fade) when they run long (the reader would wait
 * on the cursor). Each beat is measured by its longest line, so verse (a
 * beat of short lines) counts as short lines. Leans: the typical prose
 * beat (`typicalWords`: 20
 * words or fewer +2, up to 35 +1, 51 to 70 -1, over 70 -2), one-liners
 * (half the beats or more +1) and long beats (a quarter or more over 60
 * words -1). Typer at 0 or above (the default, and a tie). Never asked:
 * the editor's story settings change it.
 */
export function guessPace(blocks: ImportBlock[]): "typer" | "fade" {
  const measures = blocks
    .filter(
      (b): b is Extract<ImportBlock, { kind: "text" }> =>
        b.kind === "text" && !b.title && !b.heading
    )
    .map((b) => Math.max(...b.text.split(/\n+/).map(wordCount)))
    .sort((a, b) => a - b);
  if (!measures.length) return "typer";
  // The typical beat is the prose's (short lines count as one-liners).
  const median = typicalWords(measures);
  const share = (test: (n: number) => boolean) =>
    measures.filter(test).length / measures.length;
  const pace = GUESS.pace;
  const lean =
    band(median, pace.typicalWords) +
    (share((n) => n <= pace.oneLinerWords) >= pace.oneLinerShare
      ? pace.oneLinerPoints
      : 0) +
    (share((n) => n > pace.longWords) >= pace.longShare ? pace.longPoints : 0);
  return lean >= pace.typerFrom ? "typer" : "fade";
}
