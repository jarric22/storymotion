import type { ImportBlock } from "./scenes";

/** A line's spacing tidied. */
const tidy = (line: string) => line.replace(/[ \t]+/g, " ").trim();

/** A line this short (in words) could be a line of verse. */
const VERSE_LINE_WORDS = 12;
/** A line that ends a sentence (prose; verse mostly doesn't). */
const SENTENCE_END = /[.!?…]["'”’)\]]*$/;

/**
 * A block of lines (between blank lines), read three ways:
 * - Most lines end a sentence: each line is a paragraph of its own (pasted
 *   writing with single breaks between paragraphs: Google Docs, Notes).
 * - All short, most not ending a sentence: verse, one beat with its lines
 *   kept (a poem's stanza).
 * - Otherwise: hard-wrapped prose (email, Markdown, a .txt wrapped at
 *   about 75 characters), joined back into one paragraph.
 * One line is a paragraph.
 */
function paragraphsOf(lines: string[]): string[] {
  if (lines.length < 2) return lines;
  const ended = lines.filter((line) => SENTENCE_END.test(line)).length;
  if (ended > lines.length / 2) return lines;
  const short = lines.every(
    (line) => line.split(/\s+/).length <= VERSE_LINE_WORDS
  );
  return [short ? lines.join("\n") : lines.join(" ")];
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
