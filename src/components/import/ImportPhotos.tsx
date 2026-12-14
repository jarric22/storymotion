"use client";

import Image from "next/image";
import { useState } from "react";
import { Button, buttonClasses } from "@/components/ui/Button";
import { ChevronLeftIcon, CloseIcon, PlusIcon } from "@/components/ui/icons";
import { Sheet } from "@/components/ui/Sheet";
import { dragHasFiles, droppedImages, imagesIn } from "@/lib/import/drop";
import type { ImportOrigin, ImportPhoto } from "@/lib/import/source";
import { type PhotoEntry, type PlannedScene, isSmall } from "@/lib/import/plan";
import { IMPORT_COLUMN, ImportScreen } from "./ImportScreen";
import { PhotoPreview, type PreviewPhoto } from "./PhotoPreview";

export const pad = (n: number) => String(n).padStart(2, "0");
export const sizeLabel = (p: ImportPhoto) => `${p.width} × ${p.height}`;
/** A small chip over a tile's photo: `bg`/80, `label-small`. */
const chip =
  "rounded-sm bg-bg/80 px-1.5 py-0.5 type-label-small backdrop-blur-sm";

/**
 * Where a scene's words go when its photo is removed: the scene before it,
 * or after when it's first. Null when it has no words, or is the only one.
 */
export function wordsGoTo(
  planned: PlannedScene[],
  index: number
): number | null {
  if (!planned[index]?.beats.length || planned.length < 2) return null;
  return index > 0 ? index - 1 : 1;
}

/** The source's name for itself, in Photo Check's line. */
const SOURCE_NAME: Record<ImportOrigin, string> = {
  word: "Word",
  "google-docs": "Google Docs",
  substack: "Substack",
  riff: "Riff",
};

/** Photo Check's line when some photos may look soft: the source kept
 * smaller copies (not Antenna), keeping them is fine, and how to judge. */
function softLine(origin: ImportOrigin | undefined, count: number): string {
  const these = count === 1 ? "1 photo" : `${count} photos`;
  const who = origin
    ? `${SOURCE_NAME[origin]} ${origin === "word" ? "saved" : "keeps"} smaller copies of ${these}.`
    : `${count === 1 ? "1 photo came" : `${count} photos came`} in small.`;
  return `${who} Tap one to see how it looks full screen. Keep them as they are, or drop in your originals.`;
}

/**
 * The import's first step, Photo Check (DESIGN-SYSTEM.md → New story →
 * Photos). The line names the source that kept smaller copies and says
 * keeping them is fine. The photos sit in groups: WORTH A LOOK first (may
 * look soft full screen), then FULL SIZE, so a replacement visibly moves
 * one down; then DIDN'T MATCH, uploaded photos not yet used. No sizes on
 * the tiles: a tile opens the photo full screen (`PhotoPreview`, Phone ·
 * Desktop), so the writer judges it. Originals come in by batch upload, a
 * folder, or a drop anywhere on the step (files or folders), and are
 * matched to their scenes by look. Every small tile has Replace (top
 * right). Skipped when every photo is already full size.
 */
export function ImportPhotos({
  title,
  origin,
  planned,
  docPhotos,
  unmatched,
  skipped,
  notice,
  adding,
  onAdd,
  onReplace,
  onReplaceWith,
  onDiscard,
  onUnmatch,
  onRemove,
  onStep,
  onBack,
  backLabel = "Back to Begin Import",
  onNext,
}: {
  title: string;
  /** Where the photos came from: the line under the heading names it. */
  origin?: ImportOrigin;
  planned: PlannedScene[];
  docPhotos: ImportPhoto[];
  /** Uploaded photos that matched nothing (or were swapped back out). */
  unmatched: ImportPhoto[];
  /** Images in the document the browser couldn't read. */
  skipped: number;
  /** What the last batch upload did, e.g. "3 SWAPPED · 2 DIDN'T MATCH". */
  notice: string | null;
  adding: boolean;
  onAdd: (files: File[]) => void;
  onReplace: (key: string, file: File) => void;
  onReplaceWith: (key: string, photo: ImportPhoto) => void;
  onDiscard: (photo: ImportPhoto) => void;
  onUnmatch: (key: string) => void;
  onRemove: (key: string) => void;
  onStep: (step: number) => void;
  onBack: () => void;
  /** The back button, when it doesn\'t go to the step before (a Riff
   * piece skipped Begin Import: it goes back to the receive page). */
  backLabel?: string;
  onNext: () => void;
}) {
  const [openKey, setOpenKey] = useState<string | null>(null);
  /** A drag with files is over the step: show where to drop. */
  const [dragging, setDragging] = useState(false);
  /** Replace, when there are unmatched photos to choose from. */
  const [replacing, setReplacing] = useState<string | null>(null);
  /** An unmatched photo, tapped: which scene's photo it replaces. */
  const [placing, setPlacing] = useState<ImportPhoto | null>(null);
  const numbered = planned.map((scene, i) => ({ scene, number: i + 1 }));
  const small = numbered.filter(({ scene }) => isSmall(scene.photo));
  const full = numbered.filter(({ scene }) => !isSmall(scene.photo));
  // The preview's order: the photos worth a look first, as on screen.
  const previewPhotos: PreviewPhoto[] = [...small, ...full].map(
    ({ scene, number }) => {
      const index = number - 1;
      const to = wordsGoTo(planned, index);
      return {
        key: scene.entry.key,
        number,
        photo: scene.photo,
        before:
          scene.entry.kind === "doc" && scene.entry.original
            ? docPhotos[scene.entry.index]
            : null,
        wordsTo: to === null ? null : to + 1,
      };
    }
  );
  const openIndex = previewPhotos.findIndex((p) => p.key === openKey);
  const take = (files: File[]) => {
    const images = imagesIn(files);
    if (images.length && !adding) onAdd(images);
  };
  const replaceIndex = planned.findIndex((s) => s.entry.key === replacing);

  // Dropping originals anywhere on the step (files or folders), while
  // some photos are worth a look.
  const dropping = small.length > 0;
  const dragProps = dropping
    ? {
        onDragEnter: (event: React.DragEvent) => {
          if (!dragHasFiles(event.dataTransfer)) return;
          event.preventDefault();
          setDragging(true);
        },
        onDragOver: (event: React.DragEvent) => {
          if (!dragHasFiles(event.dataTransfer)) return;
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
          void droppedImages(event.dataTransfer).then(take);
        },
      }
    : {};

  return (
    <div className="contents" {...dragProps}>
      {dragging && (
        // Where to drop: the whole step.
        <div
          aria-hidden
          className="pointer-events-none fixed inset-3 z-50 flex items-center justify-center rounded-md border-2 border-dashed border-accent bg-bg-sunken/85"
        >
          <div className="flex flex-col items-center gap-2 text-center">
            <p className="type-display-page text-ink">Drop your originals</p>
            <p className="type-ui-body text-ink-muted">
              They&rsquo;ll find their scenes.
            </p>
          </div>
        </div>
      )}
      <ImportScreen
        step={1}
        onStep={adding ? undefined : onStep}
        title={title}
        heading="Photo Check"
        lead={
          small.length > 0
            ? softLine(origin, small.length)
            : "All your photos are full size, so they'll look great. Next, check how your text matches up."
        }
        back={{
          label: backLabel,
          icon: <ChevronLeftIcon />,
          onClick: onBack,
        }}
        actions={
          <Button onClick={onNext} disabled={adding}>
            Next
          </Button>
        }
        controls={
          (small.length > 0 || notice || skipped > 0) && (
            <div className="flex flex-col gap-2 sm:max-w-sm">
              {/* Small photos: the batch upload. All full size: the way on
              (each tile's Replace still swaps one). */}
              {small.length > 0 ? (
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
                    {adding ? "Matching…" : "Upload originals"}
                  </span>
                </label>
              ) : null}
              {/* A whole folder of originals (computers: on touch screens the
                photo library picker above does it). */}
              {small.length > 0 && (
                <label
                  className={`${buttonClasses("secondary", "tool")} hidden w-full gap-2 pointer-fine:flex has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${adding ? "cursor-progress opacity-50" : "cursor-pointer"}`}
                >
                  <input
                    type="file"
                    className="sr-only"
                    disabled={adding}
                    // A folder picker: every file in it (images kept).
                    {...{ webkitdirectory: "", directory: "" }}
                    onChange={(event) => {
                      const files = Array.from(event.target.files ?? []);
                      event.target.value = "";
                      take(files);
                    }}
                  />
                  <PlusIcon />
                  Upload a folder
                </label>
              )}
              {small.length > 0 && (
                <p className="hidden type-label-small text-ink-faint pointer-fine:block">
                  OR DROP PHOTOS OR A FOLDER ANYWHERE HERE
                </p>
              )}
              {(notice || skipped > 0) && (
                <p aria-live="polite" className="type-label text-ink-muted">
                  {[notice, skipped > 0 && `${skipped} LEFT OUT`]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              )}
            </div>
          )
        }
      >
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className={`${IMPORT_COLUMN} flex flex-col gap-5 pt-2 pb-8`}>
            {/* The ones that may look soft first; a replacement moves a
              photo down into full size. */}
            {[
              { name: "WORTH A LOOK", scenes: small },
              { name: "FULL SIZE", scenes: full },
            ].map(
              (group) =>
                group.scenes.length > 0 && (
                  <section key={group.name} className="flex flex-col gap-2">
                    <h3 className="type-label text-ink-muted">
                      {group.name} · {group.scenes.length}
                    </h3>
                    <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {group.scenes.map(({ scene, number }) => (
                        <PhotoTile
                          key={scene.entry.key}
                          entry={scene.entry}
                          number={number}
                          photo={scene.photo}
                          onOpen={() => !adding && setOpenKey(scene.entry.key)}
                          replace={
                            // Not while a batch is matching: it could
                            // overwrite the choice.
                            !isSmall(scene.photo) || adding
                              ? null
                              : unmatched.length
                                ? {
                                    choose: () => setReplacing(scene.entry.key),
                                  }
                                : {
                                    file: (file) =>
                                      onReplace(scene.entry.key, file),
                                  }
                          }
                        />
                      ))}
                    </ol>
                  </section>
                )
            )}

            {/* Uploaded photos that matched nothing: tap one to put it in
              place of a scene's photo; ✕ drops it. */}
            {unmatched.length > 0 && small.length > 0 && (
              <section className="flex flex-col gap-2">
                <h3 className="type-label text-ink-muted">
                  DIDN&rsquo;T MATCH · {unmatched.length}
                </h3>
                <ol className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                  {unmatched.map((photo) => (
                    <li key={photo.url} className="relative">
                      <button
                        type="button"
                        onClick={() => !adding && setPlacing(photo)}
                        aria-label={`Unmatched photo, ${sizeLabel(photo)}. Use it in place of a scene's photo`}
                        className="relative block aspect-[4/3] w-full overflow-hidden rounded-sm bg-bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                      >
                        <Image
                          src={photo.url}
                          alt=""
                          fill
                          sizes="(min-width: 640px) 180px, 33vw"
                          unoptimized
                          className="object-cover"
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDiscard(photo)}
                        aria-label="Drop this photo"
                        className="absolute top-1 right-1 flex size-6 items-center justify-center rounded-full bg-bg/80 text-ink backdrop-blur-sm focus-visible:outline-2 focus-visible:outline-accent"
                      >
                        <CloseIcon />
                      </button>
                    </li>
                  ))}
                </ol>
              </section>
            )}
          </div>
        </div>

        {openIndex >= 0 && (
          <PhotoPreview
            photos={previewPhotos}
            index={openIndex}
            sourceName={origin ? SOURCE_NAME[origin] : "the source"}
            onIndex={(next) => setOpenKey(previewPhotos[next].key)}
            onClose={() => setOpenKey(null)}
            onReplace={onReplace}
            onUnmatch={onUnmatch}
            onRemove={
              planned.length > 1
                ? (key) => {
                    onRemove(key);
                    setOpenKey(null);
                  }
                : undefined
            }
          />
        )}

        {/* Replace, with unmatched photos to choose from: one of them, or a
          file. */}
        {replaceIndex >= 0 && (
          <Sheet
            open
            onClose={() => setReplacing(null)}
            title="Replace photo"
            eyebrow={`SC ${pad(replaceIndex + 1)}`}
          >
            <div className="flex flex-col gap-4">
              <FileButton
                label="Upload photo"
                onFile={(file) => {
                  onReplace(planned[replaceIndex].entry.key, file);
                  setReplacing(null);
                }}
              />
              <p className="type-label text-ink-muted">DIDN&rsquo;T MATCH</p>
              <ol className="grid grid-cols-3 gap-2">
                {unmatched.map((photo) => (
                  <li key={photo.url}>
                    <button
                      type="button"
                      onClick={() => {
                        onReplaceWith(planned[replaceIndex].entry.key, photo);
                        setReplacing(null);
                      }}
                      aria-label={`Use this photo, ${sizeLabel(photo)}`}
                      className="relative block aspect-[4/3] w-full overflow-hidden rounded-sm bg-bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    >
                      <Image
                        src={photo.url}
                        alt=""
                        fill
                        sizes="120px"
                        unoptimized
                        className="object-cover"
                      />
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          </Sheet>
        )}

        {/* An unmatched photo, tapped: the scene photo it replaces, small
          ones first. */}
        {placing && (
          <Sheet open onClose={() => setPlacing(null)} title="Use in place of">
            <div className="flex flex-col gap-4">
              <SheetPhoto photo={placing} caption={sizeLabel(placing)} />
              <ol className="grid grid-cols-3 gap-2">
                {small.map(({ scene, number }) => (
                  <li key={scene.entry.key}>
                    <button
                      type="button"
                      onClick={() => {
                        onReplaceWith(scene.entry.key, placing);
                        setPlacing(null);
                      }}
                      aria-label={`Replace SC ${pad(number)}'s photo`}
                      className="relative block aspect-[4/3] w-full overflow-hidden rounded-sm bg-bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    >
                      <Image
                        src={scene.photo.url}
                        alt=""
                        fill
                        sizes="120px"
                        unoptimized
                        className="object-cover"
                      />
                      <span
                        className={`absolute top-1 left-1 ${chip} text-ink`}
                      >
                        SC {pad(number)}
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          </Sheet>
        )}
      </ImportScreen>
    </div>
  );
}

/** A secondary button over a hidden single-photo input. */
function FileButton({
  label,
  onFile,
}: {
  label: string;
  onFile: (file: File) => void;
}) {
  return (
    <label
      className={`${buttonClasses("secondary", "tool")} w-full cursor-pointer gap-2 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent`}
    >
      <input
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) onFile(file);
        }}
      />
      <PlusIcon />
      {label}
    </label>
  );
}

/** Replace on a tile: a file straight away, or a choice (unmatched photos). */
type TileReplace = { file: (file: File) => void } | { choose: () => void };

/**
 * One photo in the grid: 4:3, its scene number and ORIGINAL or NEW, no size
 * (the preview shows how it looks), and Replace top right on the ones worth
 * a look (a `bg`/80 chip, 32px tall). Tap the photo to see it full screen.
 */
function PhotoTile({
  entry,
  number,
  photo,
  onOpen,
  replace,
}: {
  entry: PhotoEntry;
  number: number;
  photo: ImportPhoto;
  onOpen: () => void;
  /** Small photos only: a full-size one needs no replacing. */
  replace: TileReplace | null;
}) {
  const tag =
    entry.kind === "added" ? "NEW" : entry.original ? "ORIGINAL" : null;
  const label = `SC ${pad(number)}`;
  const replaceClasses =
    "absolute top-1 right-1 flex h-8 cursor-pointer items-center rounded-sm bg-bg/80 px-2.5 type-ui-small text-ink backdrop-blur-sm hover:bg-bg has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent focus-visible:outline-2 focus-visible:outline-accent";

  return (
    <li className="relative">
      <button
        type="button"
        onClick={onOpen}
        aria-label={`${[label, tag].filter(Boolean).join(", ")}. See it full screen`}
        className="relative block aspect-[4/3] w-full overflow-hidden rounded-sm bg-bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <Image
          src={photo.url}
          alt=""
          fill
          sizes="(min-width: 640px) 240px, 50vw"
          unoptimized
          className="object-cover"
        />
        <span className="absolute top-1.5 left-1.5 flex flex-wrap gap-1">
          <span className={`${chip} text-ink`}>{label}</span>
          {tag && <span className={`${chip} text-ink-muted`}>{tag}</span>}
        </span>
      </button>
      {!replace ? null : "file" in replace ? (
        <label
          aria-label={`Replace ${label}'s photo`}
          className={replaceClasses}
        >
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) replace.file(file);
            }}
          />
          Replace
        </label>
      ) : (
        <button
          type="button"
          onClick={replace.choose}
          aria-label={`Replace ${label}'s photo`}
          className={replaceClasses}
        >
          Replace
        </button>
      )}
    </li>
  );
}

/** A photo, large, in a sheet: full width, at its own shape. */
export function SheetPhoto({
  photo,
  caption,
}: {
  photo: ImportPhoto;
  caption: string;
}) {
  return (
    <figure className="flex min-w-0 flex-1 flex-col gap-1.5">
      <Image
        src={photo.url}
        alt=""
        width={photo.width}
        height={photo.height}
        unoptimized
        className="h-auto w-full rounded-sm bg-bg-sunken"
      />
      <figcaption className="type-label text-ink-muted">{caption}</figcaption>
    </figure>
  );
}
