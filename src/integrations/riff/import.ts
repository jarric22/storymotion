// integration: riff
//
// In the browser: a Riff piece into an import source, for the receive
// page's Make it (`readRiff`) and a pasted Riff link (`riffSource`, from
// src/lib/import/link.ts's readLink).

import { articleSource, LinkError } from "@/lib/import/link";
import {
  type ImportPhoto,
  type ImportSource,
  measure,
} from "@/lib/import/source";
import { readRiffPiece } from "./actions";

/**
 * The writer's Riff piece into an import source (the receive page's "Make
 * it"): the server fetches it from Riff (signed, for its author only), and
 * it's read like a pasted Riff link (`riffSource`).
 */
export async function readRiff(
  pieceId: string,
  onPhotos: (done: number, total: number) => void
): Promise<ImportSource> {
  const piece = await readRiffPiece(pieceId).catch(() => null);
  if (!piece) throw new LinkError("Riff couldn't be reached. Try again.");
  if (!piece.ok) throw new LinkError(piece.error);
  return riffSource(piece, onPhotos);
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
    origin: "riff",
    riffPiece: piece.piece,
    ...(cover && { cover }),
  };
}
