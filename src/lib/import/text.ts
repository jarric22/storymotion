import type { ImportBlock } from "./scenes";

/** A line's spacing tidied. */
const tidy = (line: string) => line.replace(/[ \t]+/g, " ").trim();

/**
 * Typed or pasted text (Start from scratch) into the parser's blocks, one
 * paragraph per beat. When the text has blank lines between paragraphs
 * (most pasted writing), each block between them is a paragraph and the
 * single line breaks inside it stay (a poem keeps its lines); with no
 * blank lines at all, each line is a paragraph. Plain words only: no
 * headings or title.
 */
export function textToBlocks(text: string): ImportBlock[] {
  const normal = text.replace(/\r\n?/g, "\n").trim();
  const blank = /\n[ \t]*\n/;
  const paragraphs = blank.test(normal)
    ? normal
        .split(blank)
        .map((block) => block.split("\n").map(tidy).filter(Boolean).join("\n"))
    : normal.split("\n").map(tidy);
  return paragraphs
    .filter(Boolean)
    .map((words) => ({ kind: "text", text: words, heading: false }));
}
