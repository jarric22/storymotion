import { withDecodeSlot } from "@/lib/story/decode";
/**
 * Finding a photo's original among the writer's files (DESIGN-SYSTEM.md →
 * New story → Photos). A Word copy is usually shrunk and recompressed, so
 * pixels never match exactly; a difference hash does: the photo as a tiny
 * 9 × 8 grey grid, one bit per neighbour pair (brighter or darker). Shrinking,
 * recompression and small colour shifts barely move it.
 */

/** The grid the hash is read from: 9 across, so 8 comparisons a row. */
const COLS = 9;
const ROWS = 8;
/** Photos are halved down to about this before the grid is averaged. */
const WORK_PX = 256;
/** Bits (of 64) that may differ for two photos to be the same one. */
const MAX_DISTANCE = 12;
/** How far apart two shapes (width ÷ height) may be: Word keeps the photo
 * whole even when it shows it cropped. */
const MAX_ASPECT_GAP = 0.08;

export interface Fingerprint {
  bits: Uint8Array;
  /** Width ÷ height, upright. */
  aspect: number;
}

function canvas(width: number, height: number) {
  const el = document.createElement("canvas");
  el.width = width;
  el.height = height;
  return el;
}

/** A small copy's pixels (RGBA), and the photo's own shape. */
export interface PhotoPixels {
  data: Uint8ClampedArray;
  width: number;
  height: number;
  /** Width ÷ height of the photo itself, upright (not the rounded copy). */
  aspect: number;
}

/**
 * A small copy of a photo, upright, at most `px` on its long side (RGBA),
 * or null when the browser can't read it (a HEIC file outside Safari,
 * say). Halving step by step keeps the small version a fair average of
 * the big one, in every browser.
 */
export function samplePhoto(
  blob: Blob,
  px = WORK_PX
): Promise<PhotoPixels | null> {
  // Decoded at full size: a few at a time (`withDecodeSlot`).
  return withDecodeSlot(() => sampleNow(blob, px));
}

async function sampleNow(blob: Blob, px: number): Promise<PhotoPixels | null> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(blob, { imageOrientation: "from-image" });
  } catch {
    return null;
  }
  const aspect = bitmap.width / bitmap.height;
  let source: CanvasImageSource = bitmap;
  let width = bitmap.width;
  let height = bitmap.height;
  do {
    const scale = Math.max(0.5, px / Math.max(width, height));
    const next = canvas(
      Math.max(COLS, Math.round(width * Math.min(1, scale))),
      Math.max(ROWS, Math.round(height * Math.min(1, scale)))
    );
    next
      .getContext("2d")
      ?.drawImage(source, 0, 0, width, height, 0, 0, next.width, next.height);
    source = next;
    width = next.width;
    height = next.height;
  } while (Math.max(width, height) > px);
  bitmap.close();
  const context = (source as HTMLCanvasElement).getContext("2d");
  if (!context) return null;
  return {
    data: context.getImageData(0, 0, width, height).data,
    width,
    height,
    aspect,
  };
}

/** A photo's fingerprint, or null when the browser can't read it. */
export async function fingerprint(blob: Blob): Promise<Fingerprint | null> {
  const sample = await samplePhoto(blob);
  return sample && fingerprintOf(sample);
}

/** The fingerprint of a photo already sampled (`samplePhoto`). */
export function fingerprintOf(sample: PhotoPixels): Fingerprint {
  const { data, width, height, aspect } = sample;

  // The grey grid: each cell the average brightness of its pixels.
  const grid = new Float64Array(COLS * ROWS);
  const counts = new Uint32Array(COLS * ROWS);
  for (let y = 0; y < height; y++) {
    const row = Math.min(ROWS - 1, Math.floor((y / height) * ROWS));
    for (let x = 0; x < width; x++) {
      const col = Math.min(COLS - 1, Math.floor((x / width) * COLS));
      const i = (y * width + x) * 4;
      const cell = row * COLS + col;
      grid[cell] += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      counts[cell]++;
    }
  }
  const bits = new Uint8Array((COLS - 1) * ROWS);
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS - 1; col++) {
      const a = row * COLS + col;
      bits[row * (COLS - 1) + col] =
        grid[a] / (counts[a] || 1) > grid[a + 1] / (counts[a + 1] || 1) ? 1 : 0;
    }
  }
  return { bits, aspect };
}

/** How many of the 64 bits differ. */
function distance(a: Fingerprint, b: Fingerprint): number {
  let n = 0;
  for (let i = 0; i < a.bits.length; i++) if (a.bits[i] !== b.bits[i]) n++;
  return n;
}

/**
 * Which file is which photo's original: every pair close enough (and the
 * same shape), closest first, each photo and each file used at most once.
 * Returns file index → photo index.
 */
export function matchPhotos(
  photos: (Fingerprint | null)[],
  files: (Fingerprint | null)[]
): Map<number, number> {
  const pairs: { photo: number; file: number; d: number }[] = [];
  photos.forEach((p, photo) => {
    if (!p) return;
    files.forEach((f, file) => {
      if (!f) return;
      if (Math.abs(p.aspect / f.aspect - 1) > MAX_ASPECT_GAP) return;
      const d = distance(p, f);
      if (d <= MAX_DISTANCE) pairs.push({ photo, file, d });
    });
  });
  pairs.sort((a, b) => a.d - b.d);
  const matched = new Map<number, number>();
  const used = new Set<number>();
  for (const { photo, file } of pairs) {
    if (matched.has(file) || used.has(photo)) continue;
    matched.set(file, photo);
    used.add(photo);
  }
  return matched;
}
