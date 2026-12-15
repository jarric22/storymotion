"use client";

import Image from "next/image";
import { useState } from "react";
import { Button, buttonClasses } from "@/components/ui/Button";
import { ChevronLeftIcon, CloseIcon, PlusIcon } from "@/components/ui/icons";
import { dragHasFiles, droppedImages } from "@/lib/import/drop";
import type { ImportPhoto } from "@/lib/import/source";
import { IMPORT_COLUMN, ImportScreen, SCRATCH_STEPS } from "./ImportScreen";

/**
 * Start from scratch's Photos step (DESIGN-SYSTEM.md → New story → Start
 * from scratch): a batch upload from the camera roll, or photos and whole
 * folders dropped anywhere on the step (a dashed drop zone on computers),
 * then the photos in the order they came, each with a ✕. Where they go
 * comes later (Place). At least one is needed to go on.
 */
export function ScratchPhotos({
  title,
  photos,
  adding,
  notice,
  onAdd,
  onRemove,
  onStep,
  onBack,
  onNext,
}: {
  title: string;
  photos: ImportPhoto[];
  adding: boolean;
  /** A line about the last upload, e.g. one couldn't be read. */
  notice: string | null;
  onAdd: (files: File[]) => void;
  onRemove: (photo: ImportPhoto) => void;
  onStep: (step: number) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const [dragging, setDragging] = useState(false);

  // Dropping photos or folders anywhere on the step (as on Photo Check).
  const dragProps = {
    onDragEnter: (event: React.DragEvent) => {
      if (!dragHasFiles(event.dataTransfer)) return;
      event.preventDefault();
      setDragging(true);
    },
    onDragOver: (event: React.DragEvent) => {
      if (!dragHasFiles(event.dataTransfer)) return;
      // Always ours, so the browser never opens a dropped file in place of
      // the import.
      event.preventDefault();
      event.dataTransfer.dropEffect = adding ? "none" : "copy";
    },
    onDragLeave: (event: React.DragEvent) => {
      // Only when it leaves the step, not moving between its parts.
      if (event.currentTarget.contains(event.relatedTarget as Node)) return;
      setDragging(false);
    },
    onDrop: (event: React.DragEvent) => {
      if (!dragHasFiles(event.dataTransfer)) return;
      event.preventDefault();
      setDragging(false);
      if (adding) return;
      void droppedImages(event.dataTransfer).then((files) => {
        if (files.length) onAdd(files);
      });
    },
  };

  return (
    <div className="contents" {...dragProps}>
      {dragging && (
        <div
          aria-hidden
          className="pointer-events-none fixed inset-3 z-50 flex items-center justify-center rounded-md border-2 border-dashed border-accent bg-bg-sunken/85"
        >
          <p className="type-display-page text-ink">Drop your photos</p>
        </div>
      )}
      <ImportScreen
        step={1}
        steps={SCRATCH_STEPS}
        onStep={adding ? undefined : onStep}
        title={title}
        heading="Photos"
        lead="Add the photos for your story. You'll place them among your words in a later step."
        back={{
          label: "Back to Title",
          icon: <ChevronLeftIcon />,
          onClick: onBack,
        }}
        actions={
          <Button
            size="compact"
            onClick={onNext}
            disabled={adding || !photos.length}
          >
            Next
          </Button>
        }
        controls={
          // The drop zone, on computers (where dropping works): a dashed
          // card. On touch screens, just the button.
          <div className="flex flex-col gap-2 pointer-fine:rounded-md pointer-fine:border pointer-fine:border-dashed pointer-fine:border-border-strong pointer-fine:p-4">
            <p className="hidden type-ui-body text-ink-muted pointer-fine:block">
              Drop photos or a folder here, or add them.
            </p>
            <label
              className={`${buttonClasses("secondary", "tool")} w-full gap-2 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${adding ? "cursor-progress opacity-50" : "cursor-pointer"}`}
            >
              <input
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                disabled={adding}
                onChange={(event) => {
                  const files = Array.from(event.target.files ?? []);
                  event.target.value = "";
                  if (files.length) onAdd(files);
                }}
              />
              <PlusIcon />
              <span aria-live="polite">
                {adding ? "Adding…" : "Add photos"}
              </span>
            </label>
            <p aria-live="polite" className="type-label text-ink-muted">
              {[
                `${photos.length} ${photos.length === 1 ? "PHOTO" : "PHOTOS"}`,
                notice,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
        }
      >
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className={`${IMPORT_COLUMN} pt-2 pb-8`}>
            <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {photos.map((photo, i) => (
                <li key={photo.url} className="relative">
                  <span className="relative block aspect-[4/3] w-full overflow-hidden rounded-sm bg-bg-sunken">
                    <Image
                      src={photo.url}
                      alt=""
                      fill
                      sizes="(min-width: 640px) 240px, 50vw"
                      unoptimized
                      className="object-cover"
                    />
                  </span>
                  <button
                    type="button"
                    onClick={() => onRemove(photo)}
                    disabled={adding}
                    aria-label={`Remove photo ${i + 1}`}
                    className="absolute top-1 right-1 flex size-6 items-center justify-center rounded-full bg-bg/80 text-ink backdrop-blur-sm focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    <CloseIcon />
                  </button>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </ImportScreen>
    </div>
  );
}
