import { fetchPage } from "@/app/stories/actions";
import { markFrontMatter } from "./scenes";
import {
  htmlToBlocks,
  type ImportPhoto,
  type ImportSource,
  measure,
} from "./source";

/** Photos fetched at once. */
const AT_ONCE = 3;

/** A link that can't be read, with what to tell the writer. */
export class LinkError extends Error {}

/**
 * Substack's photo links wrap the original upload
 * (`substackcdn.com/image/fetch/<options>/<original, encoded>`): the
 * original is the full-size photo.
 */
export function substackOriginal(src: string): string {
  const at = src.search(/\/https?%3A%2F%2F/i);
  if (!src.includes("substackcdn.com/image/fetch/") || at < 0) return src;
  try {
    return decodeURIComponent(src.slice(at + 1));
  } catch {
    return src;
  }
}

/** The article: its title, and the element holding its words and photos. */
export interface Article {
  title: string;
  body: Element;
  notes: string[];
  /** The full-size address for each photo's `src`. */
  photoUrl: (src: string) => string;
}

/**
 * A Google Doc's photo links ask for a display size (`=s800`); `=s0` asks
 * for the size Google keeps (up to 2048px).
 */
export function googleOriginal(src: string): string {
  return src.replace(/=s\d+$/, "=s0");
}

/** A Google Doc's mobile view: the doc's name, and its words and photos.
 * Comments and footnote lists at the end are left out. */
function googleDoc(doc: Document): Article {
  const body = doc.querySelector(".doc-content") ?? doc.body;
  // The lists at the end: each comment or footnote starts with a link back
  // to its marker (`#cmnt_ref1`, `#ftnt_ref1`). Its own block goes (never
  // the doc around it).
  body
    .querySelectorAll('a[href^="#cmnt_ref"], a[href^="#ftnt_ref"]')
    .forEach((a) => {
      const paragraph = a.closest("p");
      const item = paragraph?.parentElement;
      if (item && item !== body && item.tagName === "DIV") item.remove();
      else paragraph?.remove();
    });
  // The markers in the words (`[a]`, `[1]`) just go.
  body
    .querySelectorAll('a[href^="#cmnt"], a[href^="#ftnt"]')
    .forEach((a) => (a.closest("sup") ?? a).remove());
  return {
    title: doc.title.replace(/\s+-\s+Google Docs$/, "").trim(),
    body,
    notes: [],
    photoUrl: googleOriginal,
  };
}

/** A Substack post: its headline and the post body, without the subscribe
 * buttons, captions and other furniture. Null when the page isn't one. */
function substackPost(doc: Document): Article | null {
  const body =
    doc.querySelector(".available-content .body.markup") ??
    doc.querySelector(".body.markup");
  if (!body) return null;
  body
    .querySelectorAll(
      [
        "figcaption",
        ".subscription-widget-wrap",
        ".subscription-widget-wrap-editor",
        ".button-wrapper",
        ".captioned-button-wrap",
        ".image-link-expand",
        ".embedded-post-wrap",
        ".footnote",
        ".footnote-anchor",
        "button",
        "script",
        "style",
      ].join(",")
    )
    .forEach((el) => el.remove());
  // A post's <picture> lists its sizes as <source>s; the <img> is enough.
  body.querySelectorAll("picture source").forEach((el) => el.remove());
  // An empty headline falls through to the page's own title.
  const title =
    doc.querySelector("h1.post-title")?.textContent?.trim() ||
    doc.querySelector('meta[property="og:title"]')?.getAttribute("content") ||
    doc.title;
  const paid = !!doc.querySelector(".paywall, [data-testid='paywall']");
  return {
    title: title.trim(),
    body,
    notes: paid ? ["FREE PART ONLY"] : [],
    photoUrl: substackOriginal,
  };
}

/** What a failed page means, for the writer. */
const PAGE_ERRORS: Record<string, string> = {
  "signed-out": "You're signed out. Sign in again, then try the link.",
  "not-a-link": "Paste a Google Docs, Substack or Riff link.",
  "not-your-riff":
    "Only the piece's author can bring it over. Sign in to Antenna with your Riff email.",
  "not-shared":
    "This doc isn't shared yet. In Google Docs: Share → Anyone with the link, then try again.",
  "not-found": "Nothing's at that link. Check it and try again.",
  "too-big": "That page is too big to read.",
  failed: "That page couldn't be read. Try again.",
};

/**
 * Read a link into an import source (DESIGN-SYSTEM.md → New story): a
 * Google Doc shared with anyone who has the link, a Substack post, or the
 * writer's own Riff piece (from Riff's export, author only). The
 * server fetches the page; it's read here into the same blocks as a Word
 * file; each photo is fetched by the server at full size (Substack's
 * originals) and measured. Photos that fail are counted, not fatal.
 */
export async function readLink(
  link: string,
  onPhotos: (done: number, total: number) => void
): Promise<ImportSource> {
  const page = await fetchPage(link).catch(() => null);
  if (!page) throw new LinkError(PAGE_ERRORS.failed);
  if (!page.ok) throw new LinkError(PAGE_ERRORS[page.reason]);

  if (page.kind === "riff") return riffSource(page, onPhotos);

  const doc = new DOMParser().parseFromString(page.html, "text/html");
  const article =
    page.kind === "google-doc" ? googleDoc(doc) : substackPost(doc);
  if (!article) throw new LinkError(PAGE_ERRORS["not-a-link"]);

  return articleSource(article, onPhotos, "No words were found at that link.");
}

/**
 * An article into an import source: every photo in it fetched by the
 * server (`/api/import/photo`, a few at a time) at its full size and
 * measured, then its words and photos as blocks. Photos that fail are
 * counted, not fatal. Shared by links and Riff pieces.
 */
export async function articleSource(
  article: Article,
  onPhotos: (done: number, total: number) => void,
  noWords: string
): Promise<ImportSource> {
  // Every photo in the article, in order. Each different one is fetched
  // once (a few at a time); one used twice is two photos (two scenes).
  const srcs = [...article.body.querySelectorAll("img")]
    .map((img) => img.getAttribute("src") ?? "")
    .filter(Boolean);
  const unique = [...new Set(srcs)];
  const fetched = new Map<string, Omit<ImportPhoto, "url">>();
  let done = 0;
  onPhotos(0, unique.length);
  let next = 0;
  const worker = async () => {
    while (next < unique.length) {
      const src = unique[next++];
      const res = await fetch(
        `/api/import/photo?url=${encodeURIComponent(article.photoUrl(src))}`
      ).catch(() => null);
      // A photo that fails partway is counted as left out, not fatal.
      try {
        if (res?.ok) {
          const blob = await res.blob();
          const size = await measure(blob);
          if (size) fetched.set(src, { blob, ...size });
        }
      } catch {
        // Left out.
      }
      onPhotos(++done, unique.length);
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, worker));

  // The photos in reading order, and which photo each <img> is, in turn.
  const photos: ImportPhoto[] = [];
  const queues = new Map<string, number[]>();
  for (const src of srcs) {
    const photo = fetched.get(src);
    if (!photo) continue;
    if (!queues.has(src)) queues.set(src, []);
    queues.get(src)!.push(photos.length);
    photos.push({ ...photo, url: URL.createObjectURL(photo.blob) });
  }
  const blocks = htmlToBlocks(article.body, (src) => queues.get(src)?.shift());
  if (!blocks.some((b) => b.kind === "text")) {
    // Nothing to import: let the photos go.
    photos.forEach((p) => URL.revokeObjectURL(p.url));
    throw new LinkError(noWords);
  }
  return {
    kind: "link",
    blocks: markFrontMatter(blocks, article.title),
    photos,
    skipped: unique.length - fetched.size,
    name: article.title,
    notes: article.notes,
  };
}

/** The piece's cover, fetched at full size and measured; null if it can't
 * be (the first scene's photo is the cover then). */
async function coverPhoto(src: string): Promise<ImportPhoto | null> {
  const res = await fetch(
    `/api/import/photo?url=${encodeURIComponent(src)}`
  ).catch(() => null);
  if (!res?.ok) return null;
  try {
    const blob = await res.blob();
    const size = await measure(blob);
    return size ? { blob, ...size, url: URL.createObjectURL(blob) } : null;
  } catch {
    return null;
  }
}

/**
 * A Riff piece (from Riff's export: a pasted link or the receive page)
 * into an import source, read like a linked page: its words as blocks,
 * each photo fetched at full size from Riff's storage and measured. The
 * title is Riff's, and the piece's own cover image (when it has one)
 * becomes the story's cover.
 */
export async function riffSource(
  piece: { piece: string; title: string; html: string; cover: string | null },
  onPhotos: (done: number, total: number) => void
): Promise<ImportSource> {
  const doc = new DOMParser().parseFromString(piece.html, "text/html");
  const firstSrc = doc.body.querySelector("img")?.getAttribute("src");
  // The piece's own cover is the title page's photo. When it's the first
  // photo anyway, that's already the cover: nothing more to fetch.
  const covering =
    piece.cover && piece.cover !== firstSrc ? coverPhoto(piece.cover) : null;
  let source: ImportSource;
  try {
    source = await articleSource(
      { title: piece.title, body: doc.body, notes: [], photoUrl: (src) => src },
      onPhotos,
      "This piece has no words to bring over."
    );
  } catch (error) {
    // Nothing to import: let the cover go too.
    const cover = await covering;
    if (cover) URL.revokeObjectURL(cover.url);
    throw error;
  }
  const cover = await covering;
  return {
    ...source,
    from: "riff",
    riffPiece: piece.piece,
    ...(cover && { cover }),
  };
}
