import { fetchPage, fetchPhoto } from "@/app/dashboard/actions";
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
interface Article {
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
  doc.querySelectorAll('a[href^="#cmnt"], a[href^="#ftnt"]').forEach((a) => {
    // A comment or footnote list item: its whole block goes; a marker in
    // the words just goes.
    const block = a.closest("div");
    if (block && block.parentElement === doc.body) block.remove();
    else a.closest("sup")?.remove();
  });
  return {
    title: doc.title.replace(/\s+-\s+Google Docs$/, "").trim(),
    body: doc.querySelector(".doc-content") ?? doc.body,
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
  const title =
    doc.querySelector("h1.post-title")?.textContent?.trim() ??
    doc.querySelector('meta[property="og:title"]')?.getAttribute("content") ??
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
  "not-a-link": "Paste a Google Docs or Substack link.",
  "not-shared":
    "This doc isn't shared yet. In Google Docs: Share → Anyone with the link, then try again.",
  "not-found": "Nothing's at that link. Check it and try again.",
  "too-big": "That page is too big to read.",
  failed: "That page couldn't be read. Try again.",
};

/**
 * Read a link into an import source (DESIGN-SYSTEM.md → New story): a
 * Google Doc shared with anyone who has the link, or a Substack post. The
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

  const doc = new DOMParser().parseFromString(page.html, "text/html");
  const article =
    page.kind === "google-doc" ? googleDoc(doc) : substackPost(doc);
  if (!article) throw new LinkError(PAGE_ERRORS["not-a-link"]);

  // Every photo in the article, in order, fetched a few at a time.
  const srcs = [
    ...new Set(
      [...article.body.querySelectorAll("img")]
        .map((img) => img.getAttribute("src") ?? "")
        .filter(Boolean)
    ),
  ];
  const fetched: (ImportPhoto | null)[] = new Array(srcs.length).fill(null);
  let done = 0;
  onPhotos(0, srcs.length);
  let next = 0;
  const worker = async () => {
    while (next < srcs.length) {
      const i = next++;
      const result = await fetchPhoto(article.photoUrl(srcs[i])).catch(
        () => null
      );
      if (result?.ok) {
        const blob = new Blob([result.bytes as BlobPart], {
          type: result.type,
        });
        const size = await measure(blob);
        if (size) {
          fetched[i] = { blob, ...size, url: URL.createObjectURL(blob) };
        }
      }
      onPhotos(++done, srcs.length);
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, worker));

  const photos: ImportPhoto[] = [];
  const photoIndex = new Map<string, number>();
  srcs.forEach((src, i) => {
    const photo = fetched[i];
    if (!photo) return;
    photoIndex.set(src, photos.length);
    photos.push(photo);
  });

  const blocks = htmlToBlocks(article.body, (src) => photoIndex.get(src));
  if (!blocks.some((b) => b.kind === "text")) {
    throw new LinkError("No words were found at that link.");
  }
  return {
    kind: "link",
    blocks: markFrontMatter(blocks, article.title),
    photos,
    skipped: srcs.length - photos.length,
    name: article.title,
    notes: article.notes,
  };
}
