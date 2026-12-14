/** The most photos one drop (or folder) brings in: a whole camera folder
 * can be thousands, and every one is read and matched on the device. */
export const MAX_DROPPED_PHOTOS = 300;

const isImage = (file: File) =>
  file.type.startsWith("image/") ||
  /\.(jpe?g|png|webp|heic|heif|gif|avif)$/i.test(file.name);

/** Every image in a list of files (a folder picked with `webkitdirectory`
 * gives everything in it), up to MAX_DROPPED_PHOTOS. */
export function imagesIn(files: Iterable<File>): File[] {
  const out: File[] = [];
  for (const file of files) {
    if (out.length >= MAX_DROPPED_PHOTOS) break;
    if (isImage(file) && !file.name.startsWith(".")) out.push(file);
  }
  return out;
}

/** A folder's entries, all of them (the browser hands them over in
 * batches until an empty one). */
function readAll(dir: FileSystemDirectoryEntry): Promise<FileSystemEntry[]> {
  const reader = dir.createReader();
  const all: FileSystemEntry[] = [];
  return new Promise((resolve) => {
    const next = () =>
      reader.readEntries(
        (batch) => {
          if (!batch.length) return resolve(all);
          all.push(...batch);
          next();
        },
        () => resolve(all)
      );
    next();
  });
}

const fileOf = (entry: FileSystemFileEntry) =>
  new Promise<File | null>((resolve) =>
    entry.file(resolve, () => resolve(null))
  );

/**
 * The images in a drop: loose files and whole folders (walked all the way
 * down), up to MAX_DROPPED_PHOTOS. Hidden files and anything that isn't an
 * image are left out.
 */
export async function droppedImages(data: DataTransfer): Promise<File[]> {
  // Entries must be taken now: the drop's items empty once it's handled.
  const entries = Array.from(data.items)
    .map((item) => item.webkitGetAsEntry?.())
    .filter((entry): entry is FileSystemEntry => !!entry);
  if (!entries.length) return imagesIn(Array.from(data.files));

  const files: File[] = [];
  const queue = [...entries];
  while (queue.length && files.length < MAX_DROPPED_PHOTOS) {
    const entry = queue.shift()!;
    if (entry.name.startsWith(".")) continue;
    if (entry.isDirectory) {
      queue.push(...(await readAll(entry as FileSystemDirectoryEntry)));
    } else {
      // Only images count towards the cap (a camera folder is full of
      // sidecar and RAW files).
      const file = await fileOf(entry as FileSystemFileEntry);
      if (file && isImage(file)) files.push(file);
    }
  }
  return imagesIn(files);
}

/** Whether a drag carries files (not text or a link from the page). */
export const dragHasFiles = (data: DataTransfer | null) =>
  !!data && Array.from(data.types).includes("Files");
