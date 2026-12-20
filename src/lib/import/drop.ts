import { MAX_PHOTOS_PER_DROP } from "@/lib/limits";

/** The most photos one drop (or folder) brings in: a whole camera folder
 * can be thousands, and every one is read and matched on the device; a
 * story holds at most `MAX_PHOTOS_PER_STORY` anyway. */
export const MAX_DROPPED_PHOTOS = MAX_PHOTOS_PER_DROP;

const isImage = (file: File) =>
  file.type.startsWith("image/") ||
  /\.(jpe?g|png|webp|heic|heif|gif|avif)$/i.test(file.name);

/** Every image in a list of files (a folder picked with `webkitdirectory`
 * gives everything in it), up to MAX_DROPPED_PHOTOS; with `skip`, the
 * images after the first that many (none past the cap). */
export function imagesIn(files: Iterable<File>, skip = 0): File[] {
  const out: File[] = [];
  let seen = 0;
  for (const file of files) {
    if (out.length >= MAX_DROPPED_PHOTOS) break;
    if (!isImage(file) || file.name.startsWith(".")) continue;
    seen += 1;
    if (seen > skip * MAX_DROPPED_PHOTOS) out.push(file);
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

/** A drop's images, and whether there were more than the cap took. */
export interface DroppedImages {
  files: File[];
  more: boolean;
  /** The folder's name, when the drop was one folder (and nothing else):
   * Bring it all in takes it as the story's title. */
  folder?: string;
}

/**
 * The images in a drop: loose files and whole folders (walked all the way
 * down), up to MAX_DROPPED_PHOTOS (`more` when some were left). Hidden
 * files and anything that isn't an image are left out.
 */
export async function droppedImages(
  data: DataTransfer
): Promise<DroppedImages> {
  // Entries must be taken now: the drop's items empty once it's handled.
  const entries = Array.from(data.items)
    .map((item) => item.webkitGetAsEntry?.())
    .filter((entry): entry is FileSystemEntry => !!entry);
  if (!entries.length) {
    const all = Array.from(data.files);
    const files = imagesIn(all);
    return {
      files,
      more: files.length === MAX_DROPPED_PHOTOS && imagesIn(all, 1).length > 0,
    };
  }

  const files: File[] = [];
  const folder =
    entries.length === 1 && entries[0].isDirectory
      ? entries[0].name
      : undefined;
  const queue = [...entries];
  // One past the cap, to know whether any were left.
  while (queue.length && files.length <= MAX_DROPPED_PHOTOS) {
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
  return {
    files: imagesIn(files),
    more: files.length > MAX_DROPPED_PHOTOS,
    folder,
  };
}

/** Whether a drag carries files (not text or a link from the page). */
export const dragHasFiles = (data: DataTransfer | null) =>
  !!data && Array.from(data.types).includes("Files");
