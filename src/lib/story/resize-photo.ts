/** The longest side a photo is shrunk to on the device before upload. */
const MAX_PX = 2560;
const QUALITY = 0.88;

/**
 * Shrink a camera-roll photo on the device before uploading: upright (the
 * browser applies its orientation), at most `MAX_PX` on its long side, as a
 * JPEG. Keeps uploads small and quick on a phone connection; the server
 * re-encodes it again (and strips any metadata). Null when the browser
 * can't read the file, e.g. a HEIC photo on a desktop browser.
 */
export async function resizePhoto(file: File): Promise<Blob | null> {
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
