"use client";

import Image from "next/image";
import { useState } from "react";
import { Button, buttonClasses } from "@/components/ui/Button";
import { ChevronLeftIcon, CloseIcon, PlusIcon } from "@/components/ui/icons";
import { RemoveButton } from "@/components/ui/RemoveButton";
import { Sheet } from "@/components/ui/Sheet";
import type { ImportPhoto } from "@/lib/import/source";
import {
  longSide,
  type PhotoEntry,
  type PlannedScene,
  isSmall,
} from "@/lib/import/plan";
import { IMPORT_COLUMN, ImportScreen } from "./ImportScreen";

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

/**
 * The import's first step, Photo Check (DESIGN-SYSTEM.md → New story →
 * Photos): every photo at full size. The photos sit in groups: SMALL first
 * (what needs doing), then FULL SIZE, so a replacement visibly moves one
 * down and an empty SMALL is done; then DIDN'T MATCH, uploaded photos not
 * yet used. Batch upload swaps in the files that are originals of these
 * photos. Every tile has Replace (top right): one tap to pick a file, or
 * one of the unmatched photos. A tile opens its photo: compare a swap (and
 * undo it) or remove it. Skipped when every photo is already full size.
 */
export function ImportPhotos({
  title,
  sourceKind,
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
  /** Where the photos came from: the line under the heading says so. */
  sourceKind: "docx" | "link";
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
  /** Replace, when there are unmatched photos to choose from. */
  const [replacing, setReplacing] = useState<string | null>(null);
  /** An unmatched photo, tapped: which scene's photo it replaces. */
  const [placing, setPlacing] = useState<ImportPhoto | null>(null);
  const numbered = planned.map((scene, i) => ({ scene, number: i + 1 }));
  const small = numbered.filter(({ scene }) => isSmall(scene.photo));
  const full = numbered.filter(({ scene }) => !isSmall(scene.photo));
  const openIndex = planned.findIndex((s) => s.entry.key === openKey);
  const open = openIndex >= 0 ? planned[openIndex] : null;
  const replaceIndex = planned.findIndex((s) => s.entry.key === replacing);

  return (
    <ImportScreen
      step={1}
      onStep={adding ? undefined : onStep}
      title={title}
      heading="Photo Check"
      lead={
        small.length > 0
          ? sourceKind === "docx"
            ? "Some of your DOCX photos were compressed. Upload the originals from your photo library for better viewing."
            : "Some of your photos came through small. Upload the originals from your photo library for better viewing."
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
                  {adding ? "Matching…" : "Batch upload replacement photos"}
                </span>
              </label>
            ) : null}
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
          {/* Small first (what needs doing); a replacement moves a photo
              down into full size. */}
          {[
            { name: "SMALL", scenes: small },
            { name: "FULL SIZE", scenes: full },
          ].map(
            (group) =>
              group.scenes.length > 0 && (
                <section key={group.name} className="flex flex-col gap-2">
                  <h3
                    className={`type-label ${group.name === "SMALL" ? "text-attention" : "text-ink-muted"}`}
                  >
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
                              ? { choose: () => setReplacing(scene.entry.key) }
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

      {open && (
        <PhotoSheet
          sourceKind={sourceKind}
          entry={open.entry}
          number={openIndex + 1}
          docPhotos={docPhotos}
          wordsTo={wordsGoTo(planned, openIndex)}
          onClose={() => setOpenKey(null)}
          onReplace={(file) => onReplace(open.entry.key, file)}
          onUnmatch={() => onUnmatch(open.entry.key)}
          onRemove={
            planned.length > 1
              ? () => {
                  onRemove(open.entry.key);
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
                    <span className={`absolute top-1 left-1 ${chip} text-ink`}>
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
 * One photo in the grid: 4:3, its scene number, ORIGINAL or NEW, and SMALL
 * (with its size) in `attention`, and Replace top right (a `bg`/80 chip,
 * 32px tall). Tap the photo to open it.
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
  const small = isSmall(photo);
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
        aria-label={`${[label, tag, small && `small, ${longSide(photo)}px`].filter(Boolean).join(", ")}. Photo details`}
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
        {small && (
          <span
            className={`absolute bottom-1.5 left-1.5 ${chip} text-attention`}
          >
            SMALL · {longSide(photo)}PX
          </span>
        )}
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

/**
 * A photo's sheet: a swap side by side, with Not a match (the document's
 * photo back); the document's photo with Replace photo; an added photo
 * alone. Each can be removed, saying where its words go.
 */
function PhotoSheet({
  sourceKind,
  entry,
  number,
  docPhotos,
  wordsTo,
  onClose,
  onReplace,
  onUnmatch,
  onRemove,
}: {
  sourceKind: "docx" | "link";
  entry: PhotoEntry;
  number: number;
  docPhotos: ImportPhoto[];
  /** The scene (index) its words join if it's removed. */
  wordsTo: number | null;
  onClose: () => void;
  onReplace: (file: File) => void;
  onUnmatch: () => void;
  /** Left out for the story's only photo. */
  onRemove?: () => void;
}) {
  const label = `SC ${pad(number)}`;
  return (
    <Sheet
      open
      onClose={onClose}
      title={entry.kind === "added" ? "New photo" : "Photo"}
      eyebrow={label}
    >
      <div className="flex flex-col gap-4">
        {entry.kind === "added" ? (
          <SheetPhoto photo={entry.photo} caption={sizeLabel(entry.photo)} />
        ) : (
          <>
            <div className="flex gap-3">
              <SheetPhoto
                photo={docPhotos[entry.index]}
                caption={`${sourceKind === "docx" ? "IN WORD" : "FROM LINK"} · ${sizeLabel(docPhotos[entry.index])}`}
              />
              {entry.original && (
                <SheetPhoto
                  photo={entry.original}
                  caption={`ORIGINAL · ${sizeLabel(entry.original)}`}
                />
              )}
            </div>
            {entry.original ? (
              <Button variant="secondary" onClick={onUnmatch}>
                Not a match
              </Button>
            ) : (
              // Only a small photo needs replacing.
              isSmall(docPhotos[entry.index]) && (
                <FileButton label="Replace photo" onFile={onReplace} />
              )
            )}
          </>
        )}
        {onRemove && (
          <RemoveButton
            label="Remove photo"
            confirmLabel={`Remove ${label}`}
            note={
              wordsTo === null
                ? undefined
                : `Its words join SC ${pad(wordsTo + 1)}.`
            }
            onRemove={onRemove}
          />
        )}
      </div>
    </Sheet>
  );
}
