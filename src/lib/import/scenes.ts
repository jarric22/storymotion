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

/**
 * The story's title: a Title paragraph (or a leading Heading 1), else the
 * source's own name for it (a file's name as a title, a page's headline).
 */
export function importTitle(blocks: ImportBlock[], known: string): string {
  const title = blocks.find((b) => b.kind === "text" && b.title);
  if (title?.kind === "text") return title.text.trim();
  return known.trim() || "Untitled";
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
 * in the document). 0 is balanced: every photo has its own stretch.
 */
function lopsided(blocks: ImportBlock[], pairing: Pairing): number {
  const photoAt = blocks.flatMap((b, at) => (b.kind === "photo" ? [at] : []));
  return pairScenes(blocks, pairing).reduce((score, scene) => {
    if (!scene.beats.length) return score + 1;
    const first = scene.beats[0].at;
    const last = scene.beats[scene.beats.length - 1].at;
    const split = photoAt.some((at) => at > first && at < last);
    return score + (split ? 1 : 0);
  }, 0);
}

/**
 * Whether words go before or after their photos, and how sure that is
 * (DESIGN-SYSTEM.md → New story → Text Match). Sure, so Text Match can be
 * skipped, when the two pairings make the same scenes (no words sit
 * between two photos) or exactly one of them is balanced (every photo its
 * own stretch of words: the writer's layout). Otherwise the less lopsided
 * one, or on a tie the document's shape (`suggestPairing`), and the step
 * shows.
 */
export function guessPairing(blocks: ImportBlock[]): PairingGuess {
  const shape = suggestPairing(blocks);
  const same =
    JSON.stringify(pairScenes(blocks, "before")) ===
    JSON.stringify(pairScenes(blocks, "after"));
  if (same) return { pairing: shape, sure: true };
  const before = lopsided(blocks, "before");
  const after = lopsided(blocks, "after");
  if (before === 0 && after > 0) return { pairing: "before", sure: true };
  if (after === 0 && before > 0) return { pairing: "after", sure: true };
  if (before === after) return { pairing: shape, sure: false };
  return { pairing: before < after ? "before" : "after", sure: false };
}

/** The import's guess at the mode, how sure it is, and why (in a few plain
 * words, for Choose Mode). */
export interface ModeGuess {
  mode: "slide" | "scroll";
  sure: boolean;
  reason: string;
}

/** A typical Slide paragraph at most: about 12 lines on a phone (a line
 * holds about 5 words at the beat size), under half the screen. */
const SLIDE_TYPICAL = 60;
/** Past this a paragraph doesn't fit a phone's screen in Slide: about 20
 * lines, the 70% of the room the editor flags as a long beat. */
const SLIDE_OVERFLOWS = 100;
/** Not sure: a typical paragraph this short leans Slide. */
const SLIDE_LEANS = 50;

/**
 * Slide or Scroll from the writing and its photos (DESIGN-SYSTEM.md → New
 * story → Choose Mode). Slide shows one paragraph at a time over a photo,
 * so a paragraph must fit a screen, and every paragraph is a tap. Sure
 * Scroll: a quarter of the paragraphs or more won't fit (over 100 words),
 * over 100 taps, or a photo per 400 words or more. Sure Slide: a typical
 * paragraph of 60 words or fewer, none over 100, 60 taps or fewer, and a
 * photo every 150 words or so (a photo with its own words on each screen).
 * Otherwise not sure: a typical paragraph of 50 words or fewer leans
 * Slide.
 */
export function guessMode(blocks: ImportBlock[]): ModeGuess {
  const text = blocks.filter(
    (b): b is Extract<ImportBlock, { kind: "text" }> =>
      b.kind === "text" && !b.title
  );
  const counts = text
    .filter((b) => !b.heading)
    .map((b) => wordCount(b.text))
    .sort((a, b) => a - b);
  if (!counts.length) return { mode: "slide", sure: false, reason: "" };
  const median = counts[Math.floor(counts.length / 2)];
  const fallback = median <= SLIDE_LEANS ? "slide" : "scroll";
  const taps = text.length;
  const words = counts.reduce((sum, n) => sum + n, 0);
  const photos = blocks.filter((b) => b.kind === "photo").length;
  const perPhoto = words / Math.max(1, photos);
  const overflowing =
    counts.filter((n) => n > SLIDE_OVERFLOWS).length / counts.length;
  const longest = counts[counts.length - 1];

  if (overflowing >= 0.25) {
    return {
      mode: "scroll",
      sure: true,
      reason: "Long paragraphs, so Scroll: it reads them like an essay.",
    };
  }
  if (taps > 100) {
    return {
      mode: "scroll",
      sure: true,
      reason: `A long piece, so Scroll: no tapping through ${taps} screens.`,
    };
  }
  if (perPhoto >= 400) {
    return {
      mode: "scroll",
      sure: true,
      reason:
        "Lots of words for each photo, so Scroll: it reads like an essay.",
    };
  }
  if (
    median <= SLIDE_TYPICAL &&
    longest <= SLIDE_OVERFLOWS &&
    taps <= 60 &&
    perPhoto <= 150
  ) {
    return {
      mode: "slide",
      sure: true,
      reason:
        "Short paragraphs and plenty of photos, so Slide: one at a time, full screen.",
    };
  }
  return { mode: fallback, sure: false, reason: "" };
}
