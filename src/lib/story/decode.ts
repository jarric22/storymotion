/**
 * Reading camera-roll photos in the browser without running out of memory.
 * A 48-megapixel photo decodes to ~190 MB of pixels; twenty at once can get
 * a phone's tab reloaded. So full decodes take turns (`withDecodeSlot`), and
 * a photo's size is read without decoding it (`imageSize`).
 */

/** Full-size decodes running at once. */
const SLOTS = 3;
let free = SLOTS;
const waiting: (() => void)[] = [];

/**
 * Run `work` (which decodes a photo at full size) once one of a few slots
 * is free, so a batch of photos never sits in memory all at once. Callers
 * may still start them all together (`Promise.all`); they take turns here.
 */
export async function withDecodeSlot<T>(work: () => Promise<T>): Promise<T> {
  if (free > 0) free--;
  else await new Promise<void>((resolve) => waiting.push(resolve));
  try {
    return await work();
  } finally {
    // Hand the slot straight to the next in line, or give it back.
    const next = waiting.shift();
    if (next) next();
    else free++;
  }
}

/**
 * A photo's width and height as it's seen (upright), from its file's
 * header: the browser loads it without decoding its pixels. Null when the
 * browser can't read it (a HEIC photo outside Safari, say).
 */
export function imageSize(
  blob: Blob
): Promise<{ width: number; height: number } | null> {
  const url = URL.createObjectURL(blob);
  return new Promise<{ width: number; height: number } | null>((resolve) => {
    const img = new Image();
    img.onload = () =>
      resolve(
        img.naturalWidth && img.naturalHeight
          ? { width: img.naturalWidth, height: img.naturalHeight }
          : null
      );
    img.onerror = () => resolve(null);
    img.src = url;
  }).finally(() => URL.revokeObjectURL(url));
}
