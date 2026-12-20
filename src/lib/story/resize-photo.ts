import { withDecodeSlot } from "./decode";

/** The longest side a photo is shrunk to on the device before upload. */
export const MAX_PX = 2048;
const QUALITY = 0.9;

/**
 * Shrink a camera-roll photo on the device before uploading: upright (the
 * browser applies its orientation), at most `MAX_PX` on its long side, as a
 * JPEG. Keeps uploads small and quick on a phone connection; the server
 * re-encodes it again (and strips any metadata). Null when the browser
 * can't read the file, e.g. a HEIC photo on a desktop browser.
 */
export function resizePhoto(file: File): Promise<Blob | null> {
  // Decoded at full size: a few at a time (`withDecodeSlot`).
  return withDecodeSlot(() => resizeNow(file));
}

async function resizeNow(file: File): Promise<Blob | null> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    return null;
  }
  const scale = Math.min(1, MAX_PX / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  return new Promise((resolve) =>
    canvas.toBlob((blob) => resolve(blob), "image/jpeg", QUALITY)
  );
}

/** Types the server reads as they are (it re-encodes them anyway). */
const AS_IS = new Set(["image/jpeg", "image/png", "image/webp"]);
/** Under the server's upload limit (4 MB), with room for the form. */
const AS_IS_BYTES = 3.5 * 1024 * 1024;

/**
 * A photo ready to upload: sent as it is when it's already small enough,
 * so it's encoded once (by the server), not twice; otherwise resized here.
 */
export async function photoForUpload(
  blob: Blob,
  size: { width: number; height: number }
): Promise<Blob | null> {
  if (
    AS_IS.has(blob.type) &&
    blob.size <= AS_IS_BYTES &&
    Math.max(size.width, size.height) <= MAX_PX
  ) {
    return blob;
  }
  return resizePhoto(
    blob instanceof File ? blob : new File([blob], "photo", { type: blob.type })
  );
}
