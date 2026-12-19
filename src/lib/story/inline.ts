/**
 * Bold and italic inside a beat (DESIGN-SYSTEM.md → Bold and italic): kept
 * as markers in the beat's own text, `*italic*`, `**bold**`, `***both***`,
 * so a beat stays a plain string. Markdown-like, so stray asterisks stay
 * text: an opening marker is followed by a non-space and a closing one
 * preceded by one ("5 * 3" and a lone footnote "*" are words), and `\*` is
 * always a literal asterisk (imports escape the source's own). Pure: runs
 * in the browser, on the server and in scripts.
 */

export type Mark = "bold" | "italic";

/** A stretch of words with one look. */
export interface Run {
  text: string;
  bold: boolean;
  italic: boolean;
}

/** A marker pair as found in the source: where its markers and words are. */
interface Pair {
  bold: boolean;
  italic: boolean;
  /** The opening marker's start (inclusive). */
  openFrom: number;
  /** The words' start: just after the opening marker. */
  from: number;
  /** The words' end: the closing marker's start. */
  to: number;
  /** Just after the closing marker. */
  closeTo: number;
}

/** An escaped asterisk, held as two private-use characters (the same
 * length as `\*`) while parsing, so offsets never shift. */
const ESCAPED = "";

const hide = (text: string) => text.replaceAll("\\*", ESCAPED);

// Three, two or one asterisks around words: non-space just inside each
// marker, the shortest match, and never a marker that is part of a longer
// run of asterisks.
const PATTERNS: { size: 1 | 2 | 3; re: RegExp }[] = [
  { size: 3, re: /(?<!\*)\*\*\*(?=[^\s*])([\s\S]*?[^\s*])\*\*\*(?!\*)/ },
  { size: 2, re: /(?<!\*)\*\*(?=[^\s])([\s\S]*?[^\s])\*\*(?!\*)/ },
  // A single closing marker never touches another asterisk, so italic
  // around bold (`*it **bold** it*`) closes at its own end.
  { size: 1, re: /(?<!\*)\*(?=[^\s*])([\s\S]*?[^\s*])\*(?!\*)/ },
];

/** Every marker pair between `from` and `to`, outermost first. */
function pairsIn(src: string, from: number, to: number, out: Pair[]): void {
  let at = from;
  while (at < to) {
    const slice = src.slice(at, to);
    let best: { index: number; size: 1 | 2 | 3; length: number } | null = null;
    for (const { size, re } of PATTERNS) {
      const m = re.exec(slice);
      if (m && (!best || m.index < best.index)) {
        best = { index: m.index, size, length: m[0].length };
      }
    }
    if (!best) return;
    const openFrom = at + best.index;
    const pair: Pair = {
      bold: best.size >= 2,
      italic: best.size !== 2,
      openFrom,
      from: openFrom + best.size,
      to: openFrom + best.length - best.size,
      closeTo: openFrom + best.length,
    };
    out.push(pair);
    pairsIn(src, pair.from, pair.to, out);
    at = pair.closeTo;
  }
}

function pairsOf(text: string): { src: string; pairs: Pair[] } {
  const src = hide(text);
  const pairs: Pair[] = [];
  pairsIn(src, 0, src.length, pairs);
  return { src, pairs };
}

/** The beat's words in stretches of one look. */
export function inlineRuns(text: string): Run[] {
  const { src, pairs } = pairsOf(text);
  // Each character's look, or null for a marker.
  const looks: ({ bold: boolean; italic: boolean } | null)[] = Array.from(
    src,
    () => ({ bold: false, italic: false })
  );
  for (const p of pairs) {
    for (let i = p.openFrom; i < p.from; i++) looks[i] = null;
    for (let i = p.to; i < p.closeTo; i++) looks[i] = null;
    for (let i = p.from; i < p.to; i++) {
      const look = looks[i];
      if (!look) continue;
      look.bold ||= p.bold;
      look.italic ||= p.italic;
    }
  }
  const runs: Run[] = [];
  for (let i = 0; i < src.length; i++) {
    const look = looks[i];
    if (!look) continue;
    // The escape's second half carries no character of its own.
    if (src[i] === "") continue;
    const ch = src[i] === "" ? "*" : src[i];
    const last = runs.at(-1);
    if (last && last.bold === look.bold && last.italic === look.italic) {
      last.text += ch;
    } else {
      runs.push({ text: ch, bold: look.bold, italic: look.italic });
    }
  }
  return runs;
}

/**
 * The text as typed, in stretches that are markers (and an escape's
 * backslash) or words: for the Script, which shows the markers faintly.
 * Joined back, the pieces are the text exactly.
 */
export function markerPieces(
  text: string
): { text: string; marker: boolean }[] {
  const { src, pairs } = pairsOf(text);
  const marker = Array.from(src, () => false);
  for (const p of pairs) {
    for (let i = p.openFrom; i < p.from; i++) marker[i] = true;
    for (let i = p.to; i < p.closeTo; i++) marker[i] = true;
  }
  // An escape's backslash is a marker too; its asterisk is a word.
  for (let i = 0; i < src.length; i++)
    if (src[i] === "\uE000") marker[i] = true;
  const pieces: { text: string; marker: boolean }[] = [];
  for (let i = 0; i < text.length; i++) {
    const last = pieces.at(-1);
    if (last && last.marker === marker[i]) last.text += text[i];
    else pieces.push({ text: text[i], marker: marker[i] });
  }
  return pieces;
}

/** The words alone, markers removed: for counts, timing and speech. */
export function plainText(text: string): string {
  if (!text.includes("*")) return text;
  return inlineRuns(text)
    .map((run) => run.text)
    .join("");
}

/** Which marks cover the whole of `start`–`end` (a caret: where it is). */
export function marksAt(
  text: string,
  start: number,
  end: number
): { bold: boolean; italic: boolean } {
  const { pairs } = pairsOf(text);
  const covers = (p: Pair) => p.from <= start && end <= p.to;
  return {
    bold: pairs.some((p) => p.bold && covers(p)),
    italic: pairs.some((p) => p.italic && covers(p)),
  };
}

/** A pair's markers for a look: `*`, `**` or `***`. */
const marker = (bold: boolean, italic: boolean) =>
  bold && italic ? "***" : bold ? "**" : italic ? "*" : "";

/**
 * Turn a mark on or off for the selection. Off: the marked stretch the
 * selection sits in loses that mark (all of it). On: the selection, its
 * edge spaces left outside, is wrapped. No selection: the word at the
 * caret, so no empty `****` is ever made; a caret between words changes
 * nothing. Returns the new text and where the selection now is.
 */
export function toggleMark(
  text: string,
  start: number,
  end: number,
  mark: Mark
): { text: string; start: number; end: number } {
  const unchanged = { text, start, end };
  const { pairs } = pairsOf(text);

  // On already: take the mark off the innermost stretch holding it.
  const holding = pairs
    .filter((p) => p[mark] && p.from <= start && end <= p.to)
    .at(-1);
  if (holding) {
    const keep = marker(
      mark === "bold" ? false : holding.bold,
      mark === "italic" ? false : holding.italic
    );
    const size = holding.from - holding.openFrom;
    const next =
      text.slice(0, holding.openFrom) +
      keep +
      text.slice(holding.from, holding.to) +
      keep +
      text.slice(holding.closeTo);
    const shift = keep.length - size;
    return {
      text: next,
      start: start + shift,
      end: end + shift,
    };
  }

  // A caret alone: the word it's in.
  let from = start;
  let to = end;
  if (from === to) {
    const isWord = (ch: string | undefined) =>
      ch !== undefined && !/[\s*]/.test(ch);
    while (isWord(text[from - 1])) from--;
    while (isWord(text[to])) to++;
    if (from === to) return unchanged;
  }
  // Edge spaces stay outside the markers.
  while (from < to && /\s/.test(text[from])) from++;
  while (to > from && /\s/.test(text[to - 1])) to--;
  if (from === to) return unchanged;

  const wrap = mark === "bold" ? "**" : "*";
  const next =
    text.slice(0, from) + wrap + text.slice(from, to) + wrap + text.slice(to);
  return {
    text: next,
    start: from + wrap.length,
    end: to + wrap.length,
  };
}

/**
 * Cut a beat's text at `at` with its marks whole on both sides: a bold or
 * italic stretch the cut falls in is closed before it and opened again
 * after, so Split keeps both halves styled. A cut beside a marker moves
 * past it, so no marker is left alone. Edge spaces are trimmed, as Split
 * does.
 */
export function splitMarked(text: string, at: number): [string, string] {
  const { pairs } = pairsOf(text);
  let cut = at;
  for (const p of pairs) {
    if (p.openFrom < cut && cut <= p.from) cut = p.openFrom;
    if (p.to <= cut && cut < p.closeTo) cut = p.closeTo;
  }
  const open = pairs.filter((p) => p.from < cut && cut < p.to);
  const bold = open.some((p) => p.bold);
  const italic = open.some((p) => p.italic);
  const head = text.slice(0, cut).trimEnd();
  const tail = text.slice(cut).trimStart();
  const m = marker(bold, italic);
  // Nothing styled on one side: no markers there.
  return [head && m ? head + m : head, tail && m ? m + tail : tail];
}

/** Real asterisks in imported words, escaped so they stay asterisks. */
export function escapeMarkers(text: string): string {
  return text.replaceAll("*", "\\*");
}
