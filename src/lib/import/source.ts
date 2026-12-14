import type { ImportBlock } from "./scenes";

/** A photo found in a source, in order, ready to check and upload. */
export interface ImportPhoto {
  blob: Blob;
  width: number;
  height: number;
  /** A `blob:` URL to show it before it's uploaded. Whoever reads the
   * photo frees it (`URL.revokeObjectURL`) when done. */
  url: string;
}

/**
 * What a source (a Word file, a link, or Start from scratch's typed words
 * and picked photos) gives the import: its words and photos in reading
 * order, and its own name for the story. Every source produces one of
 * these; the import's steps work on it the same way.
 */
/** Where an import's words and photos came from: Photo Check's line names
 * it (the source kept the smaller copies, not Antenna). */
export type ImportOrigin = "word" | "google-docs" | "substack" | "riff";

export interface ImportSource {
  kind: "docx" | "link" | "scratch";
  /** Where it came from (not for Start from scratch). */
  origin?: ImportOrigin;
  blocks: ImportBlock[];
  /** The photos the blocks point at (`photo` is an index into this). */
  photos: ImportPhoto[];
  /** Images that couldn't be read or fetched. */
  skipped: number;
  /** The source's name for the story: a file's name as a title, or a
   * page's headline. The title when the words don't hold one. */
  name: string;
  /** Short facts for the counts line, e.g. "FREE PART ONLY". */
  notes?: string[];
  // integration: riff
  /** A Riff piece (the receive page or a pasted link): the draft keeps
   * the piece's link. */
  from?: "riff";
  /** That piece's id, checked on the server against the writer's held
   * place before the draft keeps its link. */
  riffPiece?: string;
  /** A cover that isn't one of the scene photos (a Riff piece's own cover
   * image): the story's title page uses it. Without one, the first scene's
   * photo is the cover. */
  cover?: ImportPhoto;
}

/** How big a photo is, or null when the browser can't draw it. */
export async function measure(
  blob: Blob
): Promise<{ width: number; height: number } | null> {
  try {
    const bitmap = await createImageBitmap(blob);
    const size = { width: bitmap.width, height: bitmap.height };
    bitmap.close();
    return size;
  } catch {
    return null;
  }
}

/** Words pieced together, with their line breaks kept and spacing tidied. */
function tidy(parts: string[]): string {
  return parts
    .join("")
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * A paragraph's words and photos in the order they're in: words before a
 * photo, the photo (its `src`), words after it. Most paragraphs are one
 * piece of words, or a photo on its own.
 */
function piecesOf(el: Element): ({ text: string } | { src: string })[] {
  const pieces: ({ text: string } | { src: string })[] = [];
  let parts: string[] = [];
  const flush = () => {
    const text = tidy(parts);
    if (text) pieces.push({ text });
    parts = [];
  };
  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) parts.push(node.textContent ?? "");
    else if ((node as Element).tagName === "BR") parts.push("\n");
    else if ((node as Element).tagName === "IMG") {
      flush();
      pieces.push({ src: (node as Element).getAttribute("src") ?? "" });
    } else node.childNodes.forEach(walk);
  };
  walk(el);
  flush();
  return pieces;
}

/** Elements that hold paragraphs rather than words. */
const CONTAINERS = new Set([
  "DIV",
  "SECTION",
  "ARTICLE",
  "BLOCKQUOTE",
  "FIGURE",
  "UL",
  "OL",
  "TABLE",
  "TBODY",
  "THEAD",
  "TR",
  "TD",
  "TH",
]);
/** Elements that start a paragraph of their own. */
const BLOCKS = new Set([
  ...CONTAINERS,
  "P",
  "H1",
  "H2",
  "H3",
  "H4",
  "H5",
  "H6",
  "LI",
  "HR",
]);

/**
 * HTML (a Word file through mammoth, a Google Doc's export, a post's body)
 * into the parser's blocks, in reading order: each paragraph's words (one
 * paragraph, one beat; headings marked), and its photos where they sit.
 * `photoAt` says which photo an image is (by its `src`), or undefined to
 * leave it out. The title: a Title-styled paragraph (`h1.title` from Word,
 * `p.title` from Google Docs), or a Heading 1 before any words.
 */
export function htmlToBlocks(
  root: Element,
  photoAt: (src: string) => number | undefined
): ImportBlock[] {
  const blocks: ImportBlock[] = [];
  let sawText = false;
  const visit = (el: Element) => {
    const tag = el.tagName;
    // A container of paragraphs: each in turn (a lone line of words in it
    // is a paragraph too).
    if (
      CONTAINERS.has(tag) &&
      [...el.children].some((child) => BLOCKS.has(child.tagName))
    ) {
      el.childNodes.forEach((node) => {
        if (node.nodeType === Node.ELEMENT_NODE) visit(node as Element);
        else if (node.textContent?.trim()) {
          const text = tidy([node.textContent]);
          blocks.push({ kind: "text", text, heading: false });
          sawText = true;
        }
      });
      return;
    }
    const heading =
      /^H[1-6]$/.test(tag) ||
      (tag === "P" && el.classList.contains("subtitle"));
    // A paragraph may hold words and photos: each in its own place.
    for (const piece of piecesOf(el)) {
      if ("src" in piece) {
        const index = photoAt(piece.src);
        if (index !== undefined) blocks.push({ kind: "photo", photo: index });
        continue;
      }
      const title =
        el.classList.contains("title") || (tag === "H1" && !sawText);
      blocks.push(
        title && !blocks.some((b) => b.kind === "text" && b.title)
          ? { kind: "text", text: piece.text, heading: true, title: true }
          : { kind: "text", text: piece.text, heading }
      );
      sawText = true;
    }
  };
  [...root.children].forEach(visit);
  return blocks;
}
