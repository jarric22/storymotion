import { readRiffPiece } from "@/app/import/riff/actions";
import { articleSource, LinkError } from "./link";
import { type ImportPhoto, type ImportSource, measure } from "./source";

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
 * The writer's Riff piece into an import source (the receive page's "Make
 * it"): the server fetches it from Riff (signed, for its author only), and
 * it's read here like a linked page: its words as blocks, each photo
 * fetched at full size from Riff's storage and measured. The title is
 * Riff's, and the piece's own cover image (when it has one) becomes the
 * story's cover.
 */
export async function readRiff(
  onPhotos: (done: number, total: number) => void
): Promise<ImportSource> {
  const piece = await readRiffPiece().catch(() => null);
  if (!piece) throw new LinkError("Riff couldn't be reached. Try again.");
  if (!piece.ok) throw new LinkError(piece.error);
  const doc = new DOMParser().parseFromString(piece.html, "text/html");
  const firstSrc = doc.body.querySelector("img")?.getAttribute("src");
  const [source, cover] = await Promise.all([
    articleSource(
      { title: piece.title, body: doc.body, notes: [], photoUrl: (src) => src },
      onPhotos,
      "This piece has no words to bring over."
    ),
    // The piece's own cover is the title page's photo. When it's the first
    // photo anyway, that's already the cover: nothing more to fetch.
    piece.cover && piece.cover !== firstSrc ? coverPhoto(piece.cover) : null,
  ]);
  return { ...source, from: "riff", ...(cover && { cover }) };
}
