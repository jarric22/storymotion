import type { ImportBlock } from "./scenes";

/** A line's spacing tidied. */
const tidy = (line: string) => line.replace(/[ \t]+/g, " ").trim();

/** A line this short (in words) could be a line of verse. */
const VERSE_LINE_WORDS = 12;
/** A line that ends a sentence (prose; verse mostly doesn't). */
const SENTENCE_END = /[.!?…]["'”’)\]]*$/;

/**
 * Whether a block's lines are verse, kept together as one beat: two lines
 * or more, all short, and most not ending a sentence. Otherwise each line
 * is a paragraph of its own (prose pasted with single line breaks between
 * paragraphs; short dialogue ends its sentences).
 */
function isVerse(lines: string[]): boolean {
  if (lines.length < 2) return false;
  const short = lines.every(
    (line) => line.split(/\s+/).length <= VERSE_LINE_WORDS
  );
  const ended = lines.filter((line) => SENTENCE_END.test(line)).length;
  return short && ended < lines.length / 2;
}

/**
 * Typed or pasted text (Bring it all in) into the parser's blocks, one
 * paragraph per beat. Blank lines always separate; a single line break
 * separates too, unless the lines around it read as verse (`isVerse`: a
 * poem's stanza stays one beat, its lines kept). Pasted writing usually
 * has single breaks between paragraphs and blank lines only here and
 * there, so the whole text is never judged by one rule. Plain words only:
 * no headings or title.
 */
export function textToBlocks(text: string): ImportBlock[] {
  const normal = text.replace(/\r\n?/g, "\n").trim();
  const paragraphs = normal.split(/\n[ \t]*\n/).flatMap((block) => {
    const lines = block.split("\n").map(tidy).filter(Boolean);
    return isVerse(lines) ? [lines.join("\n")] : lines;
  });
  return paragraphs
    .filter(Boolean)
    .map((words) => ({ kind: "text", text: words, heading: false }));
}
