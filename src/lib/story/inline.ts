/**
 * Bold and italic inside a beat (DESIGN-SYSTEM.md → Bold and italic): kept
 * as markers in the beat's own text, `**bold**` and `*italic*`, so a beat
 * stays a plain string. A stretch of words is plain, bold or italic, never
 * both. Markdown-like, so stray asterisks stay text: an opening marker is
 * followed by a non-space and a closing one preceded by one ("5 * 3" and a
 * lone footnote "*" are words), a marker that never closes is just
 * asterisks, and `\*` is always a literal asterisk.
 *
 * One reader (`read`) and one writer (`write`): Bold, Italic, Split and
 * imports change the words' looks and write the text back the same way,
 * so the markers can't end up in an arrangement the reader misreads.
 * Pure: runs in the browser, on the server and in scripts.
 */

export type Mark = "bold" | "italic";
type Look = Mark | "plain";

/** A stretch of words with one look (never both bold and italic). */
export interface Run {
  text: string;
  bold: boolean;
  italic: boolean;
}

/** A styled stretch as found in the text: its markers and its words. */
interface Pair {
  look: Mark;
  /** The opening marker's start. */
  openFrom: number;
  /** The words' start: just after the opening marker. */
  from: number;
  /** The words' end: the closing marker's start. */
  to: number;
  /** Just after the closing marker. */
  closeTo: number;
}

const size = (look: Mark) => (look === "bold" ? 2 : 1);

/**
 * The styled stretches, read left to right: plain, then in bold or in
 * italic. In a stretch, the first run of asterisks long enough closes it
 * (preceded by a non-space); what's left of that run can open the next
 * (`**Hello***world*`: bold, then italic). One or two asterisks before a
 * non-space open; three or more out of a stretch are just asterisks. A
 * stretch that never closes leaves its opener as asterisks, and reading
 * goes on from just after it.
 */
function pairsOf(src: string, start = 0): Pair[] {
  const pairs: Pair[] = [];
  let open: { look: Mark; openFrom: number; from: number } | null = null;
  let i = start;
  while (i < src.length) {
    if (src[i] !== "*") {
      i++;
      continue;
    }
    let j = i;
    while (src[j] === "*") j++;
    const before = src[i - 1];
    const after = src[j];
    const canClose = before !== undefined && !/\s/.test(before);
    const canOpen = after !== undefined && !/\s/.test(after);
    let rest = i;
    if (open) {
      const n = size(open.look);
      if (!canClose || j - i < n) {
        i = j;
        continue;
      }
      pairs.push({ ...open, to: i, closeTo: i + n });
      open = null;
      rest = i + n;
    }
    const left = j - rest;
    if (canOpen && (left === 1 || left === 2)) {
      open = { look: left === 2 ? "bold" : "italic", openFrom: rest, from: j };
    }
    i = j;
  }
  // Never closed: its opener is asterisks; read on from after it.
  if (open) return [...pairs, ...pairsOf(src, open.from)];
  return pairs;
}

/** An escape (`\*` an asterisk, `\\` a backslash), held as two
 * private-use characters (the same length) while reading, so offsets
 * never shift. */
const ESC_SLASH = String.fromCharCode(0xe000);
const ESC_STAR = String.fromCharCode(0xe001);
const ESC_BACK = String.fromCharCode(0xe002);

/** The text with its escapes held, read left to right (`\\*` is a
 * backslash then a marker). */
function hold(text: string): string {
  let src = "";
  for (let i = 0; i < text.length; i++) {
    const next = text[i + 1];
    if (text[i] === "\\" && (next === "*" || next === "\\")) {
      src += ESC_SLASH + (next === "*" ? ESC_STAR : ESC_BACK);
      i++;
    } else src += text[i];
  }
  return src;
}

/**
 * The text read: each character of the source is a marker (or an escape's
 * backslash), or a word character with its look and the character it
 * stands for.
 */
interface Reading {
  marker: boolean[];
  look: Look[];
  /** The word character at each source position ("" for markers). */
  char: string[];
  pairs: Pair[];
}

function read(text: string): Reading {
  const src = hold(text);
  const pairs = pairsOf(src);
  const marker = Array.from(src, () => false);
  const look: Look[] = Array.from(src, () => "plain");
  for (const p of pairs) {
    for (let i = p.openFrom; i < p.from; i++) marker[i] = true;
    for (let i = p.to; i < p.closeTo; i++) marker[i] = true;
    for (let i = p.from; i < p.to; i++) look[i] = p.look;
  }
  const char = Array.from(src, (c, i) =>
    marker[i] || c === ESC_SLASH
      ? ""
      : c === ESC_STAR
        ? "*"
        : c === ESC_BACK
          ? "\\"
          : c
  );
  // An escape's backslash shows (faintly) like a marker.
  for (let i = 0; i < src.length; i++) {
    if (src[i] === ESC_SLASH) marker[i] = true;
  }
  return { marker, look, char, pairs };
}

type Letter = { char: string; look: Look };

/** The words one character at a time, with their looks. */
function lettersOf(text: string): Letter[] {
  const { char, look } = read(text);
  const letters: Letter[] = [];
  char.forEach((c, i) => {
    if (c) letters.push({ char: c, look: look[i] });
  });
  return letters;
}

/** Letters back into stretches of one look. */
function runsOf(letters: Letter[]): Run[] {
  const runs: Run[] = [];
  for (const { char, look } of letters) {
    const last = runs.at(-1);
    const bold = look === "bold";
    const italic = look === "italic";
    if (last && last.bold === bold && last.italic === italic) {
      last.text += char;
    } else runs.push({ text: char, bold, italic });
  }
  return runs;
}

/** The beat's words in stretches of one look. */
export function inlineRuns(text: string): Run[] {
  return runsOf(lettersOf(text));
}

/** The words alone, markers removed: for counts, timing and speech. */
export function plainText(text: string): string {
  if (!text.includes("*") && !text.includes("\\")) return text;
  return lettersOf(text)
    .map((l) => l.char)
    .join("");
}

const lookOf = (run: Run): Look =>
  run.bold ? "bold" : run.italic ? "italic" : "plain";

/** Two lists of runs say the same thing. */
const sameRuns = (a: Run[], b: Run[]) =>
  a.length === b.length &&
  a.every(
    (run, i) =>
      run.text === b[i].text &&
      run.bold === b[i].bold &&
      run.italic === b[i].italic
  );

/**
 * Words with their looks, written as text: a styled stretch's words
 * between its markers, its edge spaces outside them. A writer's own
 * asterisks are left as typed unless they'd read as markers; then every
 * literal asterisk (and backslash) is escaped (`\*`, `\\`). Reading the result gives back the
 * same words and looks (checked).
 */
export function write(runs: Run[]): string {
  // A stretch with only spaces in it is plain; neighbours of one look
  // join.
  const merged = runsOf(
    runs.flatMap((run) => {
      const look: Look = run.text.trim() ? lookOf(run) : "plain";
      return Array.from(run.text, (char) => ({ char, look }));
    })
  );
  const compose = (escape: boolean) =>
    merged
      .map((run) => {
        const look = lookOf(run);
        const text = escape
          ? run.text.replaceAll("\\", "\\\\").replaceAll("*", "\\*")
          : run.text;
        if (look === "plain") return text;
        const marker = look === "bold" ? "**" : "*";
        const lead = text.slice(0, text.length - text.trimStart().length);
        const trail = text.slice(text.trimEnd().length);
        return `${lead}${marker}${text.trim()}${marker}${trail}`;
      })
      .join("");
  // Spaces move outside the markers: the same words, the looks as read.
  const wanted = inlineRuns(compose(true));
  const loose = compose(false);
  return sameRuns(inlineRuns(loose), wanted) ? loose : compose(true);
}

/** The text as typed, in stretches that are markers (and an escape's
 * backslash) or words: for the Script, which shows the markers faintly.
 * Joined back, the pieces are the text exactly. */
export function markerPieces(
  text: string
): { text: string; marker: boolean }[] {
  const { marker } = read(text);
  const pieces: { text: string; marker: boolean }[] = [];
  for (let i = 0; i < text.length; i++) {
    const last = pieces.at(-1);
    if (last && last.marker === marker[i]) last.text += text[i];
    else pieces.push({ text: text[i], marker: marker[i] });
  }
  return pieces;
}

/** Which mark covers the selection (`start`–`end`, in the text as typed);
 * a caret: the stretch it's in. Never both. */
export function marksAt(
  text: string,
  start: number,
  end: number
): { bold: boolean; italic: boolean } {
  const { pairs } = read(text);
  const holding = pairs.find((p) => p.from <= start && end <= p.to);
  return {
    bold: holding?.look === "bold",
    italic: holding?.look === "italic",
  };
}

/** How many word characters come before a position in the text as typed
 * (a position inside an escape, between `\` and `*`: before it). */
function wordIndex(text: string, position: number): number {
  const { char } = read(text);
  let count = 0;
  // An escape's asterisk is its second character: it only counts once
  // the whole escape is behind the position.
  for (let i = 0; i < position && i < char.length; i++) if (char[i]) count++;
  return count;
}

/** The text's offsets around words `a`–`b` (word indexes) of written
 * text: just inside any markers. */
function selectionOf(text: string, a: number, b: number) {
  const { char } = read(text);
  const src = hold(text);
  const escaped = Array.from(src, (c) => c === ESC_STAR || c === ESC_BACK);
  // Each word character's source position (an escape: its backslash).
  const at: number[] = [];
  char.forEach((c, i) => {
    if (!c) return;
    at.push(escaped[i] ? i - 1 : i);
  });
  const start = at[a] ?? text.length;
  if (b <= a) return { start, end: start };
  const last = at[b - 1];
  return { start, end: last + (src[last] === ESC_SLASH ? 2 : 1) };
}

/**
 * Bold or Italic for the selection (offsets in the text as typed). Words
 * all in that look already: back to plain. Otherwise they take it (from
 * plain or the other look). A caret alone: the styled stretch it's in
 * when that's the mark (all of it comes off), else the word at the caret
 * (none between words: nothing changes). Edge spaces stay outside the
 * markers. Returns the new text and the same words selected.
 */
export function toggleMark(
  text: string,
  start: number,
  end: number,
  mark: Mark
): { text: string; start: number; end: number } {
  const unchanged = { text, start, end };
  const letters = lettersOf(text);
  let a = wordIndex(text, start);
  let b = wordIndex(text, end);
  if (a === b) {
    const holding = read(text).pairs.find(
      (p) => p.look === mark && p.from <= start && start <= p.to
    );
    if (holding) {
      a = wordIndex(text, holding.from);
      b = wordIndex(text, holding.to);
    } else {
      const inWord = (k: number) =>
        letters[k] !== undefined && !/\s/.test(letters[k].char);
      while (inWord(a - 1)) a--;
      while (inWord(b)) b++;
    }
  }
  while (a < b && /\s/.test(letters[a].char)) a++;
  while (b > a && /\s/.test(letters[b - 1].char)) b--;
  if (a === b) return unchanged;

  const all = letters.slice(a, b).every((l) => l.look === mark);
  const next: Look = all ? "plain" : mark;
  const changed = letters.map((l, k) =>
    k >= a && k < b ? { ...l, look: next } : l
  );
  const written = write(runsOf(changed));
  return { text: written, ...selectionOf(written, a, b) };
}

/**
 * Cut a beat's text at `at` (an offset in the text as typed) with each
 * half's looks whole: a bold or italic stretch the cut falls in is bold
 * or italic on both sides. Edge spaces are trimmed, as Split does. A cut
 * inside an escaped asterisk falls before it.
 */
export function splitMarked(text: string, at: number): [string, string] {
  const letters = lettersOf(text);
  const k = wordIndex(text, at);
  const head = letters.slice(0, k);
  const tail = letters.slice(k);
  while (head.length && /\s/.test(head[head.length - 1].char)) head.pop();
  while (tail.length && /\s/.test(tail[0].char)) tail.shift();
  return [write(runsOf(head)), write(runsOf(tail))];
}

/** Imported words with their looks, written as text: bold wins where a
 * source has both (a stretch is never both). */
export function writeImported(
  parts: { text: string; bold: boolean; italic: boolean }[]
): string {
  return write(
    parts.map((p) => ({
      text: p.text,
      bold: p.bold,
      italic: p.italic && !p.bold,
    }))
  );
}
