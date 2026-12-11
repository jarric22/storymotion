"use client";

import Image from "next/image";
import { useState } from "react";
import { Button, buttonClasses } from "@/components/ui/Button";
import { ChevronLeftIcon, PlusIcon } from "@/components/ui/icons";
import { RemoveButton } from "@/components/ui/RemoveButton";
import { Sheet } from "@/components/ui/Sheet";
import type { ImportPhoto } from "@/lib/import/docx";
import {
  longSide,
  type PhotoEntry,
  type PlannedScene,
  SHARP_PX,
} from "@/lib/import/plan";
import { ImportScreen } from "./ImportScreen";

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
 * The import's first step, Photos (DESIGN-SYSTEM.md → New story → Photos):
 * every photo at full size. A headline says how many are small, and why
 * (documents save smaller copies); the photos sit in two groups, FULL SIZE
 * then SMALL, so a swap visibly moves one up and an empty SMALL is done.
 * Add originals takes many files at once and swaps in the ones that are
 * originals of these photos; the rest are only reported. A tile opens its
 * photo: compare a swap (and undo it), replace it by hand, or remove it.
 * Skipped when every photo is already full size.
 */
export function ImportPhotos({
  title,
  planned,
  docPhotos,
  skipped,
  notice,
  adding,
  onAdd,
  onReplace,
  onUnmatch,
  onRemove,
  onBack,
  onNext,
}: {
  title: string;
  planned: PlannedScene[];
  docPhotos: ImportPhoto[];
  /** Images in the document the browser couldn't read. */
  skipped: number;
  /** What the last Add originals did, e.g. "3 SWAPPED · 2 DIDN'T MATCH". */
  notice: string | null;
  adding: boolean;
  onAdd: (files: File[]) => void;
  onReplace: (key: string, file: File) => void;
  onUnmatch: (key: string) => void;
  onRemove: (key: string) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const [openKey, setOpenKey] = useState<string | null>(null);
  const numbered = planned.map((scene, i) => ({ scene, number: i + 1 }));
  const small = numbered.filter(
    ({ scene }) => longSide(scene.photo) < SHARP_PX
  );
  const full = numbered.filter(
    ({ scene }) => longSide(scene.photo) >= SHARP_PX
  );
  const openIndex = planned.findIndex((s) => s.entry.key === openKey);
  const open = openIndex >= 0 ? planned[openIndex] : null;

  return (
    <ImportScreen
      step={1}
      title={title}
      back={{
        label: "Back to the title page",
        icon: <ChevronLeftIcon />,
        onClick: onBack,
      }}
      actions={
        <Button onClick={onNext} disabled={adding}>
          Next
        </Button>
      }
    >
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex max-w-3xl flex-col gap-5 px-4 py-6">
          {/* The state, not an instruction: how many are small (under
              SHARP_PX on the long side, soft full screen on desktop), and
              why, once. */}
          <div className="flex flex-col gap-2">
            <h2 className="type-display-title">
              {small.length === 0
                ? "Every photo is full size"
                : `${small.length} ${small.length === 1 ? "photo is" : "photos are"} small`}
            </h2>
            {small.length > 0 && (
              <p className="type-ui-body text-ink-muted">
                Documents save smaller copies of your photos. Add the originals
                and they&rsquo;ll swap in.
              </p>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <label
              className={`${buttonClasses("secondary", "tool")} w-full gap-2 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent sm:max-w-xs ${adding ? "cursor-progress opacity-50" : "cursor-pointer"}`}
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
                {adding ? "Matching…" : "Add originals"}
              </span>
            </label>
            {notice && (
              <p aria-live="polite" className="type-label text-ink">
                {notice}
              </p>
            )}
            {skipped > 0 && (
              <p
                className="type-label text-ink-muted"
                title="Images in the document that couldn't be read"
              >
                {skipped} LEFT OUT
              </p>
            )}
          </div>

          {/* Full size first; a swap moves a photo up into it. */}
          {[
            { name: "FULL SIZE", scenes: full },
            { name: "SMALL", scenes: small },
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
                        onOpen={() => setOpenKey(scene.entry.key)}
                      />
                    ))}
                  </ol>
                </section>
              )
          )}
        </div>
      </div>

      {open && (
        <PhotoSheet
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
    </ImportScreen>
  );
}

/**
 * One photo in the grid: 4:3, its scene number, ORIGINAL or NEW, and SMALL
 * (with its size) in `attention`. Tap to open it.
 */
function PhotoTile({
  entry,
  number,
  photo,
  onOpen,
}: {
  entry: PhotoEntry;
  number: number;
  photo: ImportPhoto;
  onOpen: () => void;
}) {
  const isSmall = longSide(photo) < SHARP_PX;
  const tag =
    entry.kind === "added" ? "NEW" : entry.original ? "ORIGINAL" : null;
  const label = `SC ${pad(number)}`;

  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        aria-label={`${[label, tag, isSmall && `small, ${longSide(photo)}px`].filter(Boolean).join(", ")}. Photo details`}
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
        {isSmall && (
          <span
            className={`absolute bottom-1.5 left-1.5 ${chip} text-attention`}
          >
            SMALL · {longSide(photo)}PX
          </span>
        )}
      </button>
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
  entry,
  number,
  docPhotos,
  wordsTo,
  onClose,
  onReplace,
  onUnmatch,
  onRemove,
}: {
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
                caption={`IN WORD · ${sizeLabel(docPhotos[entry.index])}`}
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
                    if (file) onReplace(file);
                  }}
                />
                Replace photo
              </label>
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
