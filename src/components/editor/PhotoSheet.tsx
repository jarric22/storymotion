"use client";

import { TuningMark } from "@/components/ui/TuningMark";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Button, buttonClasses } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { CloseIcon, PlusIcon, TrashIcon } from "@/components/ui/icons";
import { focalPosition } from "@/lib/story/focal";
import { MAX_PHOTOS_PER_STORY } from "@/lib/limits";
import { mediaUrl } from "@/lib/story/media";
import type { Media } from "@/lib/story/types";

export type RemovePhotoOutcome = "ok" | "in-use" | "signed-out" | "failed";

/** What came of adding camera-roll photos. */
export interface AddPhotosResult {
  added: Media[];
  /** File names that couldn't be read or stored. */
  skipped: string[];
  signedOut: boolean;
  /** Stopped at the story's photo limit (`MAX_PHOTOS_PER_STORY`). */
  full: boolean;
}

/** What to say when a story has as many photos as it can hold. */
function storyFullNote(count: number) {
  return `This story has ${count} photos; a story can have up to ${MAX_PHOTOS_PER_STORY}. Remove some under Not in a scene yet to add more.`;
}

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Pick a photo: from the camera roll (the usual way), or one of the
 * story's photos not in a scene yet (and, to swap, one another scene uses).
 * Two jobs (Broadcast → Add photo):
 * - `swap`: replace a scene's photo; its beats stay where they are.
 * - `new-scene`: the photo for a new scene (where it goes was decided by
 *   how the sheet opened: New scene at the cursor, or the "+" after a scene).
 */
export function PhotoSheet({
  open,
  onClose,
  mode,
  media,
  usedMediaIds,
  title,
  preview,
  sceneNumber,
  place,
  currentMediaId,
  onAddPhotos,
  onRemovePhoto,
  onSwap,
  onNewScene,
}: {
  open: boolean;
  onClose: () => void;
  mode: "swap" | "new-scene";
  media: Media[];
  /** Photos some scene uses; the rest are "not in a scene yet". */
  usedMediaIds: Set<string>;
  /** New scene: "New scene from here" (a break) or "Insert scene". */
  title?: string;
  /** New scene from here: the opening of the text that moves into it. */
  preview?: string | null;
  /** Swap: the scene and its current photo. */
  sceneNumber?: number;
  /** Swap: in place of "SC 01", where this photo is, e.g. "TITLE PAGE". */
  place?: string;
  currentMediaId?: string;
  /** Upload camera-roll photos; `onProgress` gets how many are done. */
  onAddPhotos: (
    files: File[],
    onProgress: (done: number) => void
  ) => Promise<AddPhotosResult>;
  /** Delete a photo nothing uses (file and all). */
  onRemovePhoto: (mediaId: string) => Promise<RemovePhotoOutcome>;
  onSwap?: (mediaId: string) => void;
  onNewScene?: (mediaId: string) => void;
}) {
  const [mediaId, setMediaId] = useState<string | null>(null);
  /** While adding: how many are done, of how many. */
  const [adding, setAdding] = useState<{ done: number; total: number }>();
  const [addNote, setAddNote] = useState<string>();
  /** The photos scenes already use: shown only when asked for. */
  const [choosing, setChoosing] = useState(false);
  /** The unused photo whose ✕ was tapped, awaiting confirm. */
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [removing, setRemoving] = useState(false);

  const swap = mode === "swap";
  // Closed mid-upload: the photos still join the story, but nothing is
  // applied to a scene the writer walked away from.
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const addFromCameraRoll = async (picked: File[]) => {
    if (!picked.length) return;
    setAddNote(undefined);
    // Only as many as the story has room for.
    const room = Math.max(0, MAX_PHOTOS_PER_STORY - media.length);
    const files = picked.slice(0, room);
    const leftOut = picked.length - files.length;
    if (!files.length) {
      setAddNote(storyFullNote(media.length));
      return;
    }
    setAdding({ done: 0, total: files.length });
    const result = await onAddPhotos(files, (done) =>
      setAdding({ done, total: files.length })
    );
    if (!alive.current) return;
    setAdding(undefined);
    // One photo picked: use it right away (new scene or swap) and close.
    // Several: they wait under "Not in a scene yet" to be picked.
    if (files.length === 1 && result.added.length === 1) {
      const id = result.added[0].id;
      if (swap) onSwap?.(id);
      else onNewScene?.(id);
      return;
    }
    if (result.signedOut) {
      setAddNote("You're signed out. Sign in again to add photos.");
      return;
    }
    // Both can happen at once: some over the limit, some unreadable.
    const notes: string[] = [];
    if (result.full || leftOut > 0) {
      notes.push(
        `A story can have up to ${MAX_PHOTOS_PER_STORY} photos, so ${
          leftOut + (files.length - result.added.length - result.skipped.length)
        } didn't come in. Remove some under Not in a scene yet to add more.`
      );
    }
    if (result.skipped.length) {
      notes.push(
        `Couldn't add ${result.skipped.join(", ")}. Try a JPEG or PNG, or pick it on your phone.`
      );
    }
    if (notes.length) setAddNote(notes.join(" "));
  };
  /** As many photos as a story can hold: Upload is off, and says why. */
  const full = media.length >= MAX_PHOTOS_PER_STORY;
  // Newest first, like a camera roll.
  const newestFirst = [...media].reverse();
  const unused = newestFirst.filter((m) => !usedMediaIds.has(m.id));
  const used = newestFirst.filter((m) => usedMediaIds.has(m.id));

  // Armed for delete: a tap anywhere but its trash can cancels.
  useEffect(() => {
    if (!confirmDelete) return;
    const cancel = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (!target?.closest("[data-confirm-delete]")) setConfirmDelete(null);
    };
    document.addEventListener("pointerdown", cancel, true);
    return () => document.removeEventListener("pointerdown", cancel, true);
  }, [confirmDelete]);

  const deleting = media.find((m) => m.id === confirmDelete);
  const deletePhoto = async () => {
    if (!deleting || removing) return;
    setRemoving(true);
    const outcome = await onRemovePhoto(deleting.id);
    setRemoving(false);
    if (outcome === "ok") {
      if (mediaId === deleting.id) setMediaId(null);
      setConfirmDelete(null);
      setAddNote(undefined);
    } else {
      setAddNote(
        outcome === "in-use"
          ? "Still saving. Try again in a moment."
          : outcome === "signed-out"
            ? "You're signed out. Sign in again to delete photos."
            : "Couldn't delete that photo. Try again."
      );
    }
  };

  /**
   * A photo to pick. Unused ones can be deleted: the ✕ arms it (darkened,
   * a trash can in the middle), the trash can deletes, anything else cancels.
   */
  const tile = (m: Media, deletable = false) => {
    const checked = m.id === mediaId;
    const marked = m.id === confirmDelete;
    return (
      <div key={m.id} className="relative">
        <label
          className={`relative block aspect-square cursor-pointer overflow-hidden rounded-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${checked && !marked ? "ring-2 ring-accent" : ""}`}
        >
          <input
            type="radio"
            name="photo"
            className="sr-only"
            checked={checked}
            onChange={() => setMediaId(m.id)}
            aria-label={`${m.alt}${m.id === currentMediaId ? " (this scene's photo)" : ""}`}
          />
          <Image
            src={mediaUrl(m.storagePath)}
            alt=""
            fill
            sizes="96px"
            className="object-cover"
            style={{ objectPosition: focalPosition(m.focal) }}
          />
          {m.id === currentMediaId && (
            <span className="absolute inset-x-0 bottom-0 bg-bg/80 py-0.5 text-center type-label text-ink">
              Now
            </span>
          )}
        </label>
        {marked ? (
          <div
            data-confirm-delete
            className="absolute inset-0 flex items-center justify-center rounded-sm bg-scrim/60"
          >
            <button
              type="button"
              aria-label="Delete this photo"
              autoFocus
              disabled={removing}
              onClick={deletePhoto}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  event.preventDefault();
                  setConfirmDelete(null);
                }
              }}
              className="flex size-11 cursor-pointer items-center justify-center rounded-full text-ink focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-50"
            >
              <TrashIcon />
            </button>
          </div>
        ) : (
          deletable && (
            <button
              type="button"
              aria-label="Delete photo"
              onClick={() => {
                setAddNote(undefined);
                setConfirmDelete(m.id);
              }}
              className="absolute top-1 right-1 flex size-6 cursor-pointer items-center justify-center rounded-full bg-bg/80 text-ink hover:bg-bg focus-visible:outline-2 focus-visible:outline-accent [&_svg]:size-3.5"
            >
              <CloseIcon />
            </button>
          )
        )}
      </div>
    );
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={swap ? "Swap photo" : (title ?? "New scene")}
      eyebrow={
        swap
          ? (place ?? (sceneNumber ? `SC ${pad(sceneNumber)}` : undefined))
          : undefined
      }
    >
      {preview && (
        <p className="-mt-2 mb-4 line-clamp-2 type-ui-body text-ink-muted">
          {/* Quoted, unless the beat already opens with a quote. */}
          {/^["“'‘]/.test(preview) ? preview : `“${preview}”`}
        </p>
      )}
      {/* The usual start, a photo from the camera roll; or one the story
          already has, on request. */}
      <div className="mb-5 flex flex-col gap-2">
        <div
          className={`grid gap-2 ${used.length > 0 ? "grid-cols-2" : "grid-cols-1"}`}
        >
          <label
            className={`${buttonClasses("secondary", "tool")} w-full gap-2 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${adding ? "cursor-progress" : full ? "opacity-50" : "cursor-pointer"}`}
          >
            <input
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              disabled={!!adding || full}
              onChange={(event) => {
                const files = Array.from(event.target.files ?? []);
                event.target.value = "";
                void addFromCameraRoll(files);
              }}
            />
            {adding ? (
              <>
                <TuningMark />
                <span aria-live="polite">
                  Adding {adding.done + 1} of {adding.total}…
                </span>
              </>
            ) : (
              <>
                <PlusIcon />
                Upload photo
              </>
            )}
          </label>
          {used.length > 0 && (
            <Button
              variant="secondary"
              aria-expanded={choosing}
              onClick={() => setChoosing((c) => !c)}
              className="aria-expanded:bg-control"
            >
              Choose existing
            </Button>
          )}
        </div>
        {(addNote || full) && (
          <p role="status" className="type-ui-small text-ink-muted">
            {addNote ?? storyFullNote(media.length)}
          </p>
        )}
      </div>

      {unused.length > 0 && (
        <fieldset className="mb-5">
          <legend className="mb-2 type-label text-ink-muted">
            Not in a scene yet
          </legend>
          <div className="grid grid-cols-4 gap-2">
            {unused.map((m) => tile(m, true))}
          </div>
        </fieldset>
      )}
      {/* Photos the scenes already use (in Swap, this one marked Now), on
          request: a photo can sit under more than one scene. */}
      {choosing && used.length > 0 && (
        <fieldset className="mb-5">
          <legend className="mb-2 type-label text-ink-faint">In scenes</legend>
          <div className="grid grid-cols-4 gap-2">
            {used.map((m) => tile(m))}
          </div>
        </fieldset>
      )}

      <Button
        size="page"
        className="w-full"
        disabled={!mediaId}
        onClick={() => {
          if (!mediaId) return;
          if (swap) onSwap?.(mediaId);
          else onNewScene?.(mediaId);
        }}
      >
        {!mediaId
          ? "Pick a photo"
          : swap
            ? "Swap photo"
            : title === "New section"
              ? "Add section"
              : "Add scene"}
      </Button>
    </Sheet>
  );
}
