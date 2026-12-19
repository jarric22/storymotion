import type { ImportBlock } from "./scenes";
import { escapeMarkers } from "@/lib/story/inline";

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

/** How a stretch of imported words looks. */
interface Look {
  bold: boolean;
  italic: boolean;
}

/**
 * Which class names make words italic or bold in a document's own style
 * rules: Google Docs' export styles by class (`.c3{font-style:italic}`),
 * not with tags. Read once per document.
 */
const classLooks = new WeakMap<Document, Map<string, Partial<Look>>>();
function classLooksOf(doc: Document): Map<string, Partial<Look>> {
  const known = classLooks.get(doc);
  if (known) return known;
  const looks = new Map<string, Partial<Look>>();
  doc.querySelectorAll("style").forEach((style) => {
    for (const [, name, rules] of (style.textContent ?? "").matchAll(
      /\.([\w-]+)\s*\{([^}]*)\}/g
    )) {
      const look = styleLook(rules);
      if (look.bold !== undefined || look.italic !== undefined) {
        looks.set(name, { ...looks.get(name), ...look });
      }
    }
  });
  classLooks.set(doc, looks);
  return looks;
}

/** What CSS declarations say about italic and bold (nothing: undefined). */
function styleLook(css: string): Partial<Look> {
  const look: Partial<Look> = {};
  const style = css.match(/font-style\s*:\s*(\w+)/i)?.[1]?.toLowerCase();
  if (style) look.italic = style === "italic" || style === "oblique";
  const weight = css.match(/font-weight\s*:\s*(\w+)/i)?.[1]?.toLowerCase();
  if (weight) {
    look.bold =
      weight === "bold" ||
      weight === "bolder" ||
      (/^\d+$/.test(weight) && Number(weight) >= 600);
  }
  return look;
}

/** An element's look, from the one around it: its tag, its classes'
 * rules, then its own `style` (which wins). */
function lookOf(el: Element, around: Look): Look {
  let look = { ...around };
  const tag = el.tagName;
  if (tag === "EM" || tag === "I") look.italic = true;
  if (tag === "STRONG" || tag === "B") look.bold = true;
  const byClass = classLooksOf(el.ownerDocument);
  el.classList.forEach((name) => {
    look = { ...look, ...byClass.get(name) };
  });
  const own = el.getAttribute("style");
  if (own) look = { ...look, ...styleLook(own) };
  return look;
}

/**
 * Imported words with their bold and italic as markers (`*`, `**`,
 * `***`; DESIGN-SYSTEM.md → Bold and italic): the source's own asterisks
 * escaped first, so they stay asterisks; a styled stretch's edge spaces
 * left outside its markers. Then tidied as plain words are.
 */
function marked(parts: { text: string; look: Look }[]): string {
  const runs: { text: string; look: Look }[] = [];
  for (const part of parts) {
    const text = escapeMarkers(part.text);
    const last = runs.at(-1);
    if (
      last &&
      last.look.bold === part.look.bold &&
      last.look.italic === part.look.italic
    ) {
      last.text += text;
    } else runs.push({ text, look: { ...part.look } });
  }
  return tidy(
    runs.map(({ text, look }) => {
      const marker =
        look.bold && look.italic
          ? "***"
          : look.bold
            ? "**"
            : look.italic
              ? "*"
              : "";
      const words = text.trim();
      if (!marker || !words) return text;
      const before = text.slice(0, text.length - text.trimStart().length);
      const after = text.slice(text.trimEnd().length);
      return `${before}${marker}${words}${marker}${after}`;
    })
  );
}

/**
 * A paragraph's words and photos in the order they're in: words before a
 * photo, the photo (its `src`), words after it. Most paragraphs are one
 * piece of words, or a photo on its own. Italic and bold come along as
 * markers (`marked`).
 */
function piecesOf(el: Element): ({ text: string } | { src: string })[] {
  const pieces: ({ text: string } | { src: string })[] = [];
  let parts: { text: string; look: Look }[] = [];
  const flush = () => {
    const text = marked(parts);
    if (text) pieces.push({ text });
    parts = [];
  };
  const walk = (node: Node, look: Look) => {
    if (node.nodeType === Node.TEXT_NODE) {
      parts.push({ text: node.textContent ?? "", look });
    } else if ((node as Element).tagName === "BR") {
      // A line break ends any styling: markers don't span lines.
      parts.push({ text: "\n", look: { bold: false, italic: false } });
    } else if ((node as Element).tagName === "IMG") {
      flush();
      pieces.push({ src: (node as Element).getAttribute("src") ?? "" });
    } else {
      const inner = lookOf(node as Element, look);
      node.childNodes.forEach((child) => walk(child, inner));
    }
  };
  walk(el, { bold: false, italic: false });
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
          const text = tidy([escapeMarkers(node.textContent)]);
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
