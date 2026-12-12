"use client";

import Image from "next/image";
import { Button, buttonClasses } from "@/components/ui/Button";
import { ChevronLeftIcon, CloseIcon, PlusIcon } from "@/components/ui/icons";
import type { ImportPhoto } from "@/lib/import/source";
import { IMPORT_COLUMN, ImportScreen, SCRATCH_STEPS } from "./ImportScreen";

/** A small chip over a tile's photo: `bg`/80, `label-small`. */
const chip =
  "rounded-sm bg-bg/80 px-1.5 py-0.5 type-label-small backdrop-blur-sm";

/**
 * Start from scratch's Photos step (DESIGN-SYSTEM.md → New story → Start
 * from scratch): a batch upload from the camera roll, then the photos in
 * the order picked. The first is the cover and holds the words; the rest
 * join the story in no scene, to place in the editor. At least one is
 * needed to go on.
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
  return (
    <ImportScreen
      step={1}
      steps={SCRATCH_STEPS}
      onStep={adding ? undefined : onStep}
      title={title}
      heading="Photos"
      lead="Add the photos for your story. The first one is the cover and holds your words; the rest wait in the editor for you to place."
      back={{
        label: "Back to Title",
        icon: <ChevronLeftIcon />,
        onClick: onBack,
      }}
      actions={
        <Button onClick={onNext} disabled={adding || !photos.length}>
          Next
        </Button>
      }
      controls={
        <div className="flex flex-col gap-2 sm:max-w-sm">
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
            <span aria-live="polite">{adding ? "Adding…" : "Add photos"}</span>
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
                  <span
                    className={`absolute top-1.5 left-1.5 ${chip} ${i === 0 ? "text-ink" : "text-ink-muted"}`}
                  >
                    {i === 0 ? "SC 01 · COVER" : "NOT IN A SCENE YET"}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => onRemove(photo)}
                  disabled={adding}
                  aria-label={
                    i === 0 ? "Remove the cover photo" : `Remove photo ${i + 1}`
                  }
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
  );
}
