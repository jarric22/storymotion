"use client";

import { useRef, useState } from "react";
import type React from "react";
import {
  dragHasFiles,
  droppedImages,
  MAX_DROPPED_PHOTOS,
} from "@/lib/import/drop";

/** What a drop brought, for the line under it. */
export type DropNote = "NO PHOTOS IN THAT DROP" | `THE FIRST ${number} CAME IN`;

/**
 * Photos and whole folders dropped anywhere on a step (Photo Check, Start
 * from scratch's Photos): spread `props` on the step's wrapper.
 *
 * - `dragging`: files are over the step and a drop would be taken (show
 *   where to drop). Counted per enter and leave, so moving between the
 *   step's parts never flickers it (Safari gives leaves no `relatedTarget`).
 * - `reading`: a drop's folders are still being walked; the step should
 *   wait (as while adding) so nothing changes under it.
 * - A drop is always the step's, so the browser never opens a file in
 *   place of the import; when `accepting` is false it does nothing.
 * - `onFiles` gets the images (up to `max`, MAX_DROPPED_PHOTOS unless
 *   given) and a note when none came, or the cap cut it short.
 */
export function useFileDrop({
  accepting,
  onFiles,
  max = MAX_DROPPED_PHOTOS,
}: {
  accepting: boolean;
  /** A drop matched against the story's photos reads more
   * (`MAX_PHOTOS_PER_MATCH`). */
  max?: number;
  /** `folder`: the folder's name, when the drop was one folder. */
  onFiles: (files: File[], note: DropNote | null, folder?: string) => void;
}) {
  const [over, setOver] = useState(false);
  const [reading, setReading] = useState(false);
  const depth = useRef(0);
  const taking = accepting && !reading;

  const props = {
    onDragEnter: (event: React.DragEvent) => {
      if (!dragHasFiles(event.dataTransfer)) return;
      event.preventDefault();
      depth.current += 1;
      setOver(true);
    },
    onDragOver: (event: React.DragEvent) => {
      if (!dragHasFiles(event.dataTransfer)) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = taking ? "copy" : "none";
    },
    onDragLeave: (event: React.DragEvent) => {
      if (!dragHasFiles(event.dataTransfer)) return;
      depth.current = Math.max(0, depth.current - 1);
      if (!depth.current) setOver(false);
    },
    onDrop: (event: React.DragEvent) => {
      if (!dragHasFiles(event.dataTransfer)) return;
      event.preventDefault();
      depth.current = 0;
      setOver(false);
      if (!taking) return;
      // The drop's entries are read now (they empty once it's handled);
      // its folders are walked after.
      setReading(true);
      void droppedImages(event.dataTransfer, max)
        .then(({ files, more, folder }) =>
          onFiles(
            files,
            !files.length
              ? "NO PHOTOS IN THAT DROP"
              : more
                ? `THE FIRST ${max} CAME IN`
                : null,
            folder
          )
        )
        .finally(() => setReading(false));
    },
  };

  return { dragging: over && taking, reading, props };
}
