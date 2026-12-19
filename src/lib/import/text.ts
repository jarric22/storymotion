import type { ImportBlock } from "./scenes";

/** A line's spacing tidied. */
const tidy = (line: string) => line.replace(/[ \t]+/g, " ").trim();

/** A line this short (in words) could be a line of verse. */
const VERSE_LINE_WORDS = 12;
/** A line that ends a sentence (prose; verse mostly doesn't). */
const SENTENCE_END = /[.!?…]["'”’)\]]*$/;

/** Hard-wrapped lines (email, Markdown, a .txt wrapped at about 75
 * columns) run this long, all but a paragraph's last line. */
const WRAP_MIN_CHARS = 40;
const WRAP_MAX_CHARS = 100;
/** ...and within this share of each other: a wrap's even ragged edge. */
const WRAP_SPREAD = 0.25;

/**
 * Whether a block's lines are one paragraph hard-wrapped: every line but
 * the last a similar length (40 to 100 characters, within a quarter of
 * each other), and most breaks falling mid-sentence (the line doesn't end
 * one, the next starts in lower case).
 */
function looksWrapped(lines: string[]): boolean {
  if (lines.length < 2) return false;
  const lengths = lines.slice(0, -1).map((line) => line.length);
  if (lengths.some((n) => n < WRAP_MIN_CHARS || n > WRAP_MAX_CHARS)) {
    return false;
  }
  const middle = [...lengths].sort((a, b) => a - b)[
    Math.floor(lengths.length / 2)
  ];
  if (lengths.some((n) => Math.abs(n - middle) > middle * WRAP_SPREAD)) {
    return false;
  }
  const midSentence = lines
    .slice(0, -1)
    .filter(
      (line, i) => !SENTENCE_END.test(line) && /^[a-z]/.test(lines[i + 1])
    ).length;
  return midSentence > (lines.length - 1) / 2;
}

/**
 * A block of lines (between blank lines), read three ways, splitting when
 * unsure (a wrong split is one Merge in the editor; a wrong join buries
 * every paragraph in one beat):
 * - Verse (all lines short, most not ending a sentence): one beat with
 *   its lines kept (a poem's stanza).
 * - Hard-wrapped prose (`looksWrapped`): joined back into one paragraph.
 * - Otherwise: each line a paragraph of its own (pasted writing with
 *   single breaks between paragraphs; dates, headings and dialogue).
 */
function paragraphsOf(lines: string[]): string[] {
  if (lines.length < 2) return lines;
  // Verse first: run-on lines of even length look wrapped too, and joining
  // a poem loses its line breaks. Wrapped prose (about 75 columns) has
  // lines past VERSE_LINE_WORDS, so it isn't taken for verse.
  const short = lines.every(
    (line) => line.split(/\s+/).length <= VERSE_LINE_WORDS
  );
  const ended = lines.filter((line) => SENTENCE_END.test(line)).length;
  if (short && ended < lines.length / 2) return [lines.join("\n")];
  if (looksWrapped(lines)) return [lines.join(" ")];
  return lines;
}

/**
 * Typed or pasted text (Bring it all in) into the parser's blocks, one
 * paragraph per beat. Blank lines always separate; within a block the lines
 * are read as paragraphs, verse or wrapped prose (`paragraphsOf`), so the
 * whole text is never judged by one rule. Plain words only: no headings or
 * title.
 */
export function textToBlocks(text: string): ImportBlock[] {
  const normal = text.replace(/\r\n?/g, "\n").trim();
  const paragraphs = normal
    .split(/\n[ \t]*\n/)
    .flatMap((block) =>
      paragraphsOf(block.split("\n").map(tidy).filter(Boolean))
    );
  return paragraphs
    .filter(Boolean)
    .map((words) => ({ kind: "text", text: words, heading: false }));
}
