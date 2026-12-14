import { markFrontMatter, fileTitle } from "./scenes";
import {
  htmlToBlocks,
  type ImportPhoto,
  type ImportSource,
  measure,
} from "./source";

/** Word's own styles, mapped so the title and headings come through. */
const STYLE_MAP = [
  "p[style-name='Title'] => h1.title:fresh",
  "p[style-name='Subtitle'] => h2:fresh",
];

/**
 * Read a Word file on the device (it's never uploaded whole): its words and
 * photos in reading order (DESIGN-SYSTEM.md → New story). mammoth turns it
 * into HTML; each embedded image is collected as it's met; images a
 * browser can't draw (old vector formats, charts) are left out.
 */
export async function readDocx(file: File): Promise<ImportSource> {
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
  const name = fileTitle(file.name);
  const blocks = htmlToBlocks(doc.body, (src) =>
    photoIndex.get(Number(src.replace("#photo-", "")))
  );
  return {
    kind: "docx",
    origin: "word",
    // Opening lines (a title, a date, "Chapter 1") aren't the story's
    // first paragraph.
    blocks: markFrontMatter(blocks, name),
    photos,
    skipped: images.length - photos.length,
    name,
  };
}
