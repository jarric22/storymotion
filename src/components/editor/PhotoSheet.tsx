"use client";

import Image from "next/image";
import { useState } from "react";
import { Button, buttonClasses } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { PlusIcon } from "@/components/ui/icons";
import { focalPosition } from "@/lib/story/focal";
import { mediaUrl } from "@/lib/story/media";
import type { Media } from "@/lib/story/types";

/** What came of adding camera-roll photos. */
export interface AddPhotosResult {
  added: Media[];
  /** File names that couldn't be read or stored. */
  skipped: string[];
  signedOut: boolean;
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
  currentMediaId,
  onAddPhotos,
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
  currentMediaId?: string;
  /** Upload camera-roll photos; `onProgress` gets how many are done. */
  onAddPhotos: (
    files: File[],
    onProgress: (done: number) => void
  ) => Promise<AddPhotosResult>;
  onSwap?: (mediaId: string) => void;
  onNewScene?: (mediaId: string) => void;
}) {
  const [mediaId, setMediaId] = useState<string | null>(null);
  /** While adding: how many are done, of how many. */
  const [adding, setAdding] = useState<{ done: number; total: number }>();
  const [addNote, setAddNote] = useState<string>();

  const addFromCameraRoll = async (files: File[]) => {
    if (!files.length) return;
    setAddNote(undefined);
    setAdding({ done: 0, total: files.length });
    const result = await onAddPhotos(files, (done) =>
      setAdding({ done, total: files.length })
    );
    setAdding(undefined);
    // One photo: use it. Several: they wait in the grid to be picked.
    if (result.added.length === 1) setMediaId(result.added[0].id);
    if (result.signedOut) {
      setAddNote("You're signed out. Sign in again to add photos.");
    } else if (result.skipped.length) {
      const names = result.skipped.join(", ");
      setAddNote(
        `Couldn't add ${names}. Try a JPEG or PNG, or pick it on your phone.`
      );
    }
  };
  const swap = mode === "swap";

  // Newest first, like a camera roll.
  const newestFirst = [...media].reverse();
  const unused = newestFirst.filter((m) => !usedMediaIds.has(m.id));
  const used = newestFirst.filter((m) => usedMediaIds.has(m.id));

  const tile = (m: Media) => {
    const checked = m.id === mediaId;
    return (
      <label
        key={m.id}
        className={`relative aspect-square cursor-pointer overflow-hidden rounded-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${checked ? "ring-2 ring-accent" : ""}`}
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
          <span className="absolute inset-x-0 bottom-0 bg-bg/80 py-0.5 text-center type-label-small text-ink">
            Now
          </span>
        )}
      </label>
    );
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={swap ? "Swap photo" : (title ?? "New scene")}
      eyebrow={swap && sceneNumber ? `SC ${pad(sceneNumber)}` : undefined}
    >
      {preview && (
        <p className="-mt-2 mb-4 line-clamp-2 type-ui-body text-ink-muted">
          {/* Quoted, unless the beat already opens with a quote. */}
          {/^["“'‘]/.test(preview) ? preview : `“${preview}”`}
        </p>
      )}
      {/* The usual start: a photo from the camera roll. */}
      <div className="mb-5 flex flex-col gap-2">
        <label
          className={`${buttonClasses("secondary", "tool")} w-full gap-2 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${adding ? "cursor-progress" : "cursor-pointer"}`}
        >
          <input
            type="file"
            accept="image/*"
            multiple
            className="sr-only"
            disabled={!!adding}
            onChange={(event) => {
              const files = Array.from(event.target.files ?? []);
              event.target.value = "";
              void addFromCameraRoll(files);
            }}
          />
          {adding ? (
            <span aria-live="polite">
              Adding {adding.done + 1} of {adding.total}…
            </span>
          ) : (
            <>
              <PlusIcon />
              Add from camera roll
            </>
          )}
        </label>
        {addNote && (
          <p role="status" className="type-ui-small text-ink-muted">
            {addNote}
          </p>
        )}
      </div>

      {unused.length > 0 && (
        <fieldset className="mb-5">
          <legend className="mb-2 type-label text-ink-muted">
            Not in a scene yet
          </legend>
          <div className="grid grid-cols-4 gap-2">{unused.map(tile)}</div>
        </fieldset>
      )}
      {/* Swap only: photos the scenes use (this one marked Now), quieter. */}
      {swap && used.length > 0 && (
        <fieldset className="mb-5">
          <legend className="mb-2 type-label text-ink-faint">In scenes</legend>
          <div className="grid grid-cols-4 gap-2">{used.map(tile)}</div>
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
        {!mediaId ? "Pick a photo" : swap ? "Swap photo" : "Add scene"}
      </Button>
    </Sheet>
  );
}
