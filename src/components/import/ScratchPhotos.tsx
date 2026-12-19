"use client";

import { TuningMark } from "@/components/ui/TuningMark";
import Image from "next/image";
import { useState } from "react";
import { Button, buttonClasses } from "@/components/ui/Button";
import { CloseIcon, PlusIcon } from "@/components/ui/icons";
import type { ImportPhoto } from "@/lib/import/source";
import { type DropNote, useFileDrop } from "@/hooks/useFileDrop";
import { IMPORT_COLUMN, ImportScreen, SCRATCH_STEPS } from "./ImportScreen";

/**
 * Bring it all in's Photos step (DESIGN-SYSTEM.md → New story → Bring
 * it all in): a batch upload from the camera roll, or photos and whole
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
  /** `folder`: a dropped folder's name (a title, if there's none yet). */
  onAdd: (files: File[], folder?: string) => void;
  onRemove: (photo: ImportPhoto) => void;
  onStep: (step: number) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  /** What the last drop brought, when it needs saying (none, or cut at
   * the cap). */
  const [dropNote, setDropNote] = useState<DropNote | null>(null);
  const drop = useFileDrop({
    accepting: !adding,
    onFiles: (files, note, folder) => {
      setDropNote(note);
      if (files.length) onAdd(files, folder);
    },
  });
  /** Adding, or a drop's folders still being read: the step waits. */
  const busy = adding || drop.reading;
  const lines = [notice, dropNote].filter(Boolean).join(" · ");

  return (
    <div className="contents" {...drop.props}>
      {drop.dragging && (
        <div
          aria-hidden
          className="pointer-events-none fixed inset-3 z-[60] flex items-center justify-center rounded-md border-2 border-dashed border-accent bg-bg-sunken/85"
        >
          <p className="type-display-page text-ink">Drop your photos</p>
        </div>
      )}
      <ImportScreen
        step={0}
        steps={SCRATCH_STEPS}
        onStep={busy ? undefined : onStep}
        title={title}
        heading="Photos"
        lead="Add the photos for your story. You'll place them among your words in a later step."
        back={{
          label: "Cancel",
          icon: <CloseIcon />,
          onClick: onBack,
        }}
        actions={
          <Button
            size="compact"
            onClick={onNext}
            disabled={busy || !photos.length}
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
              className={`${buttonClasses("secondary", "tool")} w-full gap-2 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${busy ? "cursor-progress opacity-50" : "cursor-pointer"}`}
            >
              <input
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                disabled={busy}
                onChange={(event) => {
                  const files = Array.from(event.target.files ?? []);
                  event.target.value = "";
                  setDropNote(null);
                  if (files.length) onAdd(files);
                }}
              />
              {busy ? <TuningMark /> : <PlusIcon />}
              <span aria-live="polite">{busy ? "Adding…" : "Add photos"}</span>
            </label>
            {/* Only when an upload or drop had a problem (no count on
                screen: the photos show it). Screen readers hear the count
                and the problem, so the region always stays. */}
            <p
              aria-live="polite"
              // Out of sight (but still read) when there's only the count.
              className={lines ? "type-label text-ink-muted" : "sr-only"}
            >
              <span className="sr-only">
                {`${photos.length} ${photos.length === 1 ? "photo" : "photos"}${lines ? ". " : ""}`}
              </span>
              {lines}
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
                    onClick={() => {
                      // The last drop's note no longer fits.
                      setDropNote(null);
                      onRemove(photo);
                    }}
                    disabled={busy}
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
