import { readRiffPiece } from "@/app/import/riff/actions";
import { articleSource, LinkError } from "./link";
import type { ImportSource } from "./source";

/**
 * The writer's Riff piece into an import source (the receive page's "Make
 * it"): the server fetches it from Riff (signed, for its author only), and
 * it's read here like a linked page: its words as blocks, each photo
 * fetched at full size from Riff's storage and measured. The title is
 * Riff's.
 */
export async function readRiff(
  onPhotos: (done: number, total: number) => void
): Promise<ImportSource> {
  const piece = await readRiffPiece().catch(() => null);
  if (!piece) throw new LinkError("Riff couldn't be reached. Try again.");
  if (!piece.ok) throw new LinkError(piece.error);
  const doc = new DOMParser().parseFromString(piece.html, "text/html");
  const source = await articleSource(
    { title: piece.title, body: doc.body, notes: [], photoUrl: (src) => src },
    onPhotos,
    "This piece has no words to bring over."
  );
  return { ...source, from: "riff" };
}
