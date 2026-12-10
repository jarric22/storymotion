import type { ImportBlock } from "./scenes";

/** A photo found in the document, in order, ready to resize and upload. */
export interface ImportPhoto {
  blob: Blob;
  width: number;
  height: number;
  /** A `blob:` URL to show it before it's uploaded. Whoever reads the
   * photo frees it (`URL.revokeObjectURL`) when done. */
  url: string;
}

export interface DocxContent {
  blocks: ImportBlock[];
  /** The photos the blocks point at (`photo` is an index into this). */
  photos: ImportPhoto[];
  /** Images the browser couldn't draw (old vector formats, charts). */
  skipped: number;
}

/** Word's own styles, mapped so the title and headings come through. */
const STYLE_MAP = [
  "p[style-name='Title'] => h1.title:fresh",
  "p[style-name='Subtitle'] => h2:fresh",
];

/** How big a photo is, or null when the browser can't draw it. */
async function measure(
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

/** A paragraph's words, with its line breaks kept and spacing tidied. */
function textOf(el: Element): string {
  const parts: string[] = [];
  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) parts.push(node.textContent ?? "");
    else if ((node as Element).tagName === "BR") parts.push("\n");
    else if ((node as Element).tagName !== "IMG") node.childNodes.forEach(walk);
  };
  walk(el);
  return parts
    .join("")
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Read a Word file on the device (it's never uploaded whole): its words and
 * photos in reading order (DESIGN-SYSTEM.md → New story). mammoth
 * turns it into HTML; each embedded image is collected as it's met.
 */
export async function readDocx(file: File): Promise<DocxContent> {
  const mammoth = await import("mammoth");
  const images: Blob[] = [];
  const result = await mammoth.convertToHtml(
    { arrayBuffer: await file.arrayBuffer() },
    {
      styleMap: STYLE_MAP,
      convertImage: mammoth.images.imgElement(async (image) => {
        images.push(
          new Blob([await image.readAsArrayBuffer()], {
            type: image.contentType,
          })
        );
        return { src: `#photo-${images.length - 1}` };
      }),
    }
  );

  // Each image, measured: the ones a browser can't draw are left out.
  const sizes = await Promise.all(images.map(measure));
  const photos: ImportPhoto[] = [];
  const photoIndex = new Map<number, number>();
  sizes.forEach((size, i) => {
    if (!size) return;
    photoIndex.set(i, photos.length);
    photos.push({
      blob: images[i],
      ...size,
      url: URL.createObjectURL(images[i]),
    });
  });

  const doc = new DOMParser().parseFromString(result.value, "text/html");
  const blocks: ImportBlock[] = [];
  let sawText = false;
  const visit = (el: Element) => {
    // Photos first, in place: a paragraph may hold a photo and words.
    const tag = el.tagName;
    if (
      tag === "UL" ||
      tag === "OL" ||
      tag === "TABLE" ||
      tag === "TBODY" ||
      tag === "TR" ||
      tag === "TD" ||
      tag === "TH" ||
      tag === "THEAD"
    ) {
      [...el.children].forEach(visit);
      return;
    }
    for (const img of el.querySelectorAll("img")) {
      const n = Number(img.getAttribute("src")?.replace("#photo-", ""));
      const index = photoIndex.get(n);
      if (index !== undefined) blocks.push({ kind: "photo", photo: index });
    }
    const text = textOf(el);
    if (!text) return;
    const heading = /^H[1-6]$/.test(tag);
    // The title: a Title-style paragraph, or a Heading 1 before any words.
    const title =
      (tag === "H1" && el.classList.contains("title")) ||
      (tag === "H1" && !sawText);
    blocks.push(
      title && !blocks.some((b) => b.kind === "text" && b.title)
        ? { kind: "text", text, heading: true, title: true }
        : { kind: "text", text, heading }
    );
    sawText = true;
  };
  [...doc.body.children].forEach(visit);

  return { blocks, photos, skipped: images.length - photos.length };
}
