import { readRiffPiece } from "@/app/import/riff/actions";
import { LinkError, riffSource } from "./link";
import type { ImportSource } from "./source";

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
