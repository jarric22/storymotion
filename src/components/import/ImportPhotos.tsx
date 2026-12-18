"use client";

import Image from "next/image";
import { Fragment, type ReactNode, useState } from "react";
import { Button, buttonClasses } from "@/components/ui/Button";
import { ChevronLeftIcon, CloseIcon, UploadIcon } from "@/components/ui/icons";
import { Sheet } from "@/components/ui/Sheet";
import { imagesIn } from "@/lib/import/drop";
import { type DropNote, useFileDrop } from "@/hooks/useFileDrop";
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

/**
 * Photo Check's line: what the step is for (how sharp the photos from the
 * source will look), and when none are soft, that they're set.
 */
function photoLine(origin: ImportOrigin | undefined, soft: number): string {
  const from = origin
    ? `your photos from ${SOURCE_NAME[origin]}`
    : "your photos";
  const check = `This step checks how sharp ${from} will look full screen.`;
  return soft ? check : `${check} They're all full size, so they're set.`;
}

/**
 * Photo Check (DESIGN-SYSTEM.md → New story → Photo Check): how sharp the
 * source's photos will look full screen. Shown only when some may look
 * soft. The photos sit in groups: WORTH A CHECK first (still to decide, in
 * the swap box: drop full-size photos or a folder there, or upload them,
 * or Skip), then KEEPERS (full size, or kept), then NOT IN A SCENE YET
 * (added photos that matched none; they come into the editor's photos not
 * in a scene, ready for new scenes). The tiles are just the photo: one
 * opens it full screen (`PhotoPreview`), where every action is; Keep or a
 * full-size Swap moves on to the next, and the last one moves the import
 * on. Originals are matched by look and swap in.
 */
export function ImportPhotos({
  kept,
  onKeep,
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
  steps,
  step = 0,
  onStep,
  onBack,
  backLabel = "Back",
  last = false,
  onNext,
}: {
  /** Photos the writer looked at and kept as they are (they sit in
   * KEEPERS). Held by the import, so they stay kept between steps. */
  kept: ReadonlySet<string>;
  onKeep: (key: string) => void;
  title: string;
  /** Where the photos came from: the line under the heading names it. */
  origin?: ImportOrigin;
  planned: PlannedScene[];
  docPhotos: ImportPhoto[];
  /** Uploaded photos that matched nothing (or were swapped back out). */
  unmatched: ImportPhoto[];
  /** Images in the document the browser couldn't read. */
  skipped: number;
  /** What the last batch upload couldn't do, e.g. "2 COULDN'T BE READ". */
  notice: string | null;
  adding: boolean;
  onAdd: (files: File[]) => void;
  /** Resolves to the photo it became (null: couldn't be read). */
  onReplace: (key: string, file: File) => Promise<ImportPhoto | null>;
  onReplaceWith: (key: string, photo: ImportPhoto) => void;
  onDiscard: (photo: ImportPhoto) => void;
  onUnmatch: (key: string) => void;
  onRemove: (key: string) => void;
  /** The import's steps shown (only those that apply), and which this
   * is. */
  steps?: readonly string[];
  step?: number;
  onStep: (step: number) => void;
  onBack: () => void;
  /** The back button's name: the step before, or on the first step
   * Cancel import (Back to the receive page, for a Riff piece). */
  backLabel?: string;
  /** The import's last step: its button imports, and looking through
   * every photo doesn't (Import does, when the writer's ready). */
  last?: boolean;
  onNext: () => void;
}) {
  const [openKey, setOpenKey] = useState<string | null>(null);
  /** The group the preview was opened from: its arrows stay in it (still
   * to decide, or KEEPERS). */
  const [openGroup, setOpenGroup] = useState<"check" | "keepers">("check");
  /** The photo whose full-size swap just landed: the preview plays its
   * reveal. */
  const [revealKey, setRevealKey] = useState<string | null>(null);
  /** A swap in the preview is being read. */
  const [swapping, setSwapping] = useState(false);
  /** An unmatched photo, tapped: which scene's photo it replaces. */
  const [placing, setPlacing] = useState<ImportPhoto | null>(null);
  const numbered = planned.map((scene, i) => ({ scene, number: i + 1 }));
  /** Still to decide: its copy from the source (or itself) may look soft,
   * and the writer hasn't kept it yet. A full-size swap in the preview
   * stays to decide until Keep (Old or New), so it doesn't move out from
   * under the writer; one dropped or uploaded here is kept at once
   * (`addPhotos`), to KEEPERS. */
  const pending = (key: string) => {
    const scene = planned.find((s) => s.entry.key === key);
    if (!scene || kept.has(key)) return false;
    const source =
      scene.entry.kind === "doc" ? docPhotos[scene.entry.index] : null;
    return isSmall(scene.photo) || (!!source && isSmall(source));
  };
  // Still to decide (see `pending`): it stays here, swapped or not, until
  // the writer keeps it, so the order holds while they look.
  const small = numbered.filter(({ scene }) => pending(scene.entry.key));
  const full = numbered.filter(({ scene }) => !pending(scene.entry.key));
  // The preview runs through the group it was opened from, in its order on
  // screen; a photo that has just changed group (a keeper swapped for a
  // soft file) stays with it until it's closed.
  const inGroup = openGroup === "check" ? small : full;
  const previewGroup = inGroup.some(({ scene }) => scene.entry.key === openKey)
    ? inGroup
    : [...small, ...full].filter(({ scene }) => scene.entry.key === openKey);
  const previewPhotos: PreviewPhoto[] = previewGroup.map(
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
  /** The writer has decided about a photo: on to the next one still to
   * decide; with none left, the step is done and the import moves on. */
  const advance = (key: string) => {
    setRevealKey(null);
    const next = [...small, ...full].find(
      ({ scene }) => scene.entry.key !== key && pending(scene.entry.key)
    );
    if (next) {
      // Still to decide: its group's arrows and Keep, wherever the preview
      // was opened from (a keeper swapped for a soft file).
      setOpenGroup("check");
      setOpenKey(next.scene.entry.key);
      return;
    }
    setOpenKey(null);
    if (!last) onNext();
  };
  /** Keep what's showing: New (as it is, or the swapped-in file) or Old
   * (the source's copy back). It moves to KEEPERS, then on. A keeper
   * already: Keep just closes. */
  const keep = (key: string, choice: "old" | "new") => {
    // Old: the source's copy back, wherever the photo sits.
    if (choice === "old") onUnmatch(key);
    if (!pending(key)) {
      setOpenKey(null);
      return;
    }
    onKeep(key);
    advance(key);
  };
  /** Swap in a file. It stays on screen: a full-size one plays the reveal
   * (old to new) and waits for Keep. */
  const swap = async (key: string, file: File) => {
    // Held while the file is read: nothing in the preview acts on a photo
    // that's about to change.
    setSwapping(true);
    try {
      const photo = await onReplace(key, file);
      if (photo && !isSmall(photo)) setRevealKey(key);
    } finally {
      setSwapping(false);
    }
  };
  const take = (files: File[]) => {
    const images = imagesIn(files);
    if (images.length && !busy) onAdd(images);
  };

  /** What the last drop brought, when it needs saying. */
  const [dropNote, setDropNote] = useState<DropNote | null>(null);
  // Dropping photos anywhere on the step (files or folders): originals
  // swap in, the rest wait in the editor. Not while a photo is open full
  // screen (Swap replaces that one).
  const drop = useFileDrop({
    accepting: !openKey && !adding,
    onFiles: (files, note) => {
      setDropNote(note);
      take(files);
    },
  });
  /** Matching, or a drop's folders still being read: the step waits. */
  const busy = adding || drop.reading;

  return (
    <div className="contents" {...drop.props}>
      {drop.dragging && !small.length && (
        // Where to drop, with no photos to swap: the whole step.
        <div
          aria-hidden
          className="pointer-events-none fixed inset-3 z-50 flex items-center justify-center rounded-md border-2 border-dashed border-accent bg-bg-sunken/85"
        >
          <div className="flex flex-col items-center gap-2 text-center">
            <p className="type-display-page text-ink">Drop your photos</p>
            <p className="type-ui-body text-ink-muted">
              They&rsquo;ll wait in the editor for new scenes.
            </p>
          </div>
        </div>
      )}
      <ImportScreen
        step={step}
        steps={steps}
        onStep={busy ? undefined : onStep}
        title={title}
        heading="Photo Check"
        lead={photoLine(origin, small.length)}
        back={{
          label: backLabel,
          icon:
            backLabel === "Cancel import" ? <CloseIcon /> : <ChevronLeftIcon />,
          onClick: onBack,
        }}
        actions={
          <Button size="compact" onClick={onNext} disabled={busy}>
            {last ? "Import" : "Next"}
          </Button>
        }
        controls={
          (notice || dropNote || skipped > 0) && (
            <p aria-live="polite" className="type-label text-ink-muted">
              {[notice, dropNote, skipped > 0 && `${skipped} LEFT OUT`]
                .filter(Boolean)
                .join(" · ")}
            </p>
          )
        }
      >
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className={`${IMPORT_COLUMN} flex flex-col gap-5 pt-2 pb-8`}>
            {/* The ones that may look soft first; a replacement moves a
              photo down into full size. */}
            {[
              { name: "WORTH A CHECK", scenes: small },
              { name: "KEEPERS", scenes: full },
            ].map(
              (group) =>
                group.scenes.length > 0 && (
                  <Fragment key={group.name}>
                    <section
                      className={
                        group.name === "WORTH A CHECK"
                          ? // The swap box: drop the originals on the photos
                            // they replace (a dashed drop zone on computers, a
                            // plain card on touch screens; lit while dragging).
                            `relative flex flex-col gap-2 rounded-md border p-3 transition-colors sm:p-4 ${drop.dragging ? "border-accent bg-accent/10" : "border-border pointer-fine:border-dashed pointer-fine:border-border-strong"}`
                          : "flex flex-col gap-2"
                      }
                    >
                      {group.name === "WORTH A CHECK" && drop.dragging && (
                        <div
                          aria-hidden
                          className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-md bg-bg-sunken/80"
                        >
                          <p className="type-display-page text-ink">
                            Drop to swap them in
                          </p>
                        </div>
                      )}
                      <h3 className="type-label text-ink-muted">
                        {group.name} · {group.scenes.length}
                      </h3>
                      <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                        {group.scenes.map(({ scene }) => (
                          <PhotoTile
                            key={scene.entry.key}
                            entry={scene.entry}
                            photo={scene.photo}
                            onOpen={() => {
                              if (busy) return;
                              setOpenGroup(
                                group.name === "KEEPERS" ? "keepers" : "check"
                              );
                              setOpenKey(scene.entry.key);
                            }}
                          />
                        ))}
                      </ol>
                      {/* Check, then swap: under the photos worth a check (or,
                        with none, under the full-size ones). */}
                      {(group.name === "WORTH A CHECK" ||
                        (group.name === "KEEPERS" && !small.length)) && (
                        <AddPhotos
                          line={
                            small.length ? (
                              <>
                                <span className="pointer-fine:hidden">
                                  Have the full-size originals on your device?
                                  Upload them and they&rsquo;ll swap in.
                                </span>
                                <span className="hidden pointer-fine:inline">
                                  Drop full-size photos or a folder here, or
                                  upload them. They&rsquo;ll swap in.
                                </span>
                              </>
                            ) : (
                              "Have more photos? Add them and they'll wait in the editor for new scenes."
                            )
                          }
                          label={
                            small.length ? "Full-size photos" : "More photos"
                          }
                          hint={!small.length}
                          onSkip={small.length ? onNext : undefined}
                          adding={busy}
                          onFiles={(files) => {
                            setDropNote(null);
                            take(files);
                          }}
                        />
                      )}
                    </section>
                  </Fragment>
                )
            )}

            {/* Added photos that matched none of these: imported in no scene
              (the editor's Not in a scene yet), ready for new scenes. Tap
              one to use it in place of a photo here; ✕ leaves it out. */}
            {unmatched.length > 0 && (
              <section className="flex flex-col gap-2">
                <div className="flex flex-col gap-0.5">
                  <h3 className="type-label text-ink-muted">
                    NOT IN A SCENE YET · {unmatched.length}
                  </h3>
                  <p className="type-label-small text-ink-faint">
                    THEY COME INTO THE EDITOR, READY FOR NEW SCENES
                  </p>
                </div>
                <ol className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                  {unmatched.map((photo) => (
                    <li key={photo.url} className="relative">
                      <button
                        type="button"
                        onClick={() => !busy && setPlacing(photo)}
                        aria-label="Added photo, not in a scene. Use it in place of a photo"
                        className="group relative block aspect-[4/3] w-full cursor-pointer overflow-hidden rounded-sm bg-bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                      >
                        <Image
                          src={photo.url}
                          alt=""
                          fill
                          sizes="(min-width: 640px) 180px, 33vw"
                          unoptimized
                          className="object-cover transition-transform duration-300 ease-out motion-safe:group-hover:scale-105 motion-safe:group-focus-visible:scale-105"
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          // The last drop's note no longer fits.
                          setDropNote(null);
                          onDiscard(photo);
                        }}
                        aria-label="Leave this photo out"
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
            reveal={revealKey === openKey}
            busy={swapping}
            onIndex={(next) => {
              setRevealKey(null);
              setOpenKey(previewPhotos[next].key);
            }}
            onClose={() => {
              setRevealKey(null);
              setOpenKey(null);
            }}
            onKeep={keep}
            decided={openGroup === "keepers"}
            onReplace={(key, file) => void swap(key, file)}
            onRemove={
              planned.length > 1
                ? (key) => {
                    setDropNote(null);
                    onRemove(key);
                    setOpenKey(null);
                  }
                : undefined
            }
          />
        )}

        {/* An added photo, tapped: the photo it replaces, the ones worth a
          look first. */}
        {placing && (
          <Sheet open onClose={() => setPlacing(null)} title="Use in place of">
            <div className="flex flex-col gap-4">
              <SheetPhoto photo={placing} caption={sizeLabel(placing)} />
              <ol className="grid grid-cols-3 gap-2">
                {[...small, ...full].map(({ scene }) => (
                  <li key={scene.entry.key}>
                    <button
                      type="button"
                      onClick={() => {
                        onReplaceWith(scene.entry.key, placing);
                        setPlacing(null);
                      }}
                      aria-label="Use it in place of this photo"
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

/**
 * Adding photos, under the grid: a line on what they're for and one
 * button (the photo library or files; several at once). On computers,
 * photos or whole folders can also be dropped anywhere on the step. Matches
 * swap in as originals; the rest wait under NOT IN A SCENE YET.
 */
function AddPhotos({
  line,
  label,
  hint,
  adding,
  onFiles,
  onSkip,
}: {
  line: ReactNode;
  /** What the photos are (the icon says upload): "Full-size photos". */
  label: string;
  /** The drop hint under the button (computers), when the drop isn't
   * already the box this sits in. */
  hint: boolean;
  adding: boolean;
  onFiles: (files: File[]) => void;
  /** Skip: keep the photos as they are and go on (the step is optional). */
  onSkip?: () => void;
}) {
  return (
    <div className="mt-2 flex flex-col gap-2">
      <p className="type-ui-body text-ink-muted">{line}</p>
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
            if (files.length) onFiles(files);
          }}
        />
        <UploadIcon />
        <span aria-live="polite">{adding ? "Matching…" : label}</span>
      </label>
      {hint && (
        <p className="hidden type-label-small text-ink-faint pointer-fine:block">
          OR DROP PHOTOS OR A FOLDER ANYWHERE HERE
        </p>
      )}
      {onSkip && (
        <button
          type="button"
          onClick={onSkip}
          disabled={adding}
          className="flex min-h-11 cursor-pointer items-center justify-center self-center rounded-sm px-2 type-ui-small text-ink-muted underline underline-offset-4 transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-50"
        >
          Skip, keep these photos
        </button>
      )}
    </div>
  );
}

/**
 * One photo in the grid: 4:3, NEW when it was added, nothing else
 * (no size, no scene number: the preview shows how it looks, and every
 * action is there). Tap the photo to see it full screen.
 */
function PhotoTile({
  entry,
  photo,
  onOpen,
}: {
  entry: PhotoEntry;
  photo: ImportPhoto;
  onOpen: () => void;
}) {
  // A photo added at Text Match is NEW; a swapped one needs no tag (it
  // moved to KEEPERS, which says it).
  const tag = entry.kind === "added" ? "NEW" : null;

  return (
    <li className="relative">
      <button
        type="button"
        onClick={onOpen}
        aria-label={`${tag ? `${tag.toLowerCase()} photo` : "Photo"}. See it full screen`}
        className="group relative block aspect-[4/3] w-full cursor-pointer overflow-hidden rounded-sm bg-bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <Image
          src={photo.url}
          alt=""
          fill
          sizes="(min-width: 640px) 240px, 50vw"
          unoptimized
          // A little zoom on hover: it opens (none with reduced motion).
          className="object-cover transition-transform duration-300 ease-out motion-safe:group-hover:scale-105 motion-safe:group-focus-visible:scale-105"
        />
        {tag && (
          <span className={`absolute top-1.5 left-1.5 ${chip} text-ink-muted`}>
            {tag}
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
