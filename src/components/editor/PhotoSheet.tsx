"use client";

import Image from "next/image";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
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

/** Where a new scene goes: starting at the cursor, or a breather after. */
export type NewScenePlacement = "here" | "breather";

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Pick one of the story's photos. Two jobs (Broadcast → Add photo):
 * - `swap`: replace a scene's photo; its beats stay where they are.
 * - `new-scene`: start a new scene with the photo, either at the cursor (the
 *   beat and the ones after it move to the new scene) or as a breather after
 *   this scene (the photo holds on its own, no text).
 */
export function PhotoSheet({
  open,
  onClose,
  mode,
  media,
  sceneNumber,
  currentMediaId,
  beatCount,
  beatIndex = null,
  onAddPhotos,
  onSwap,
  onNewScene,
}: {
  open: boolean;
  onClose: () => void;
  mode: "swap" | "new-scene";
  media: Media[];
  sceneNumber: number;
  currentMediaId: string;
  beatCount: number;
  /** New scene: the cursor's beat index in the scene. */
  beatIndex?: number | null;
  /** Upload camera-roll photos; `onProgress` gets how many are done. */
  onAddPhotos: (
    files: File[],
    onProgress: (done: number) => void
  ) => Promise<AddPhotosResult>;
  onSwap?: (mediaId: string) => void;
  onNewScene?: (mediaId: string, placement: NewScenePlacement) => void;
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
  const canCut = beatIndex !== null && beatIndex > 0;
  const [placement, setPlacement] = useState<NewScenePlacement>(
    canCut ? "here" : "breather"
  );
  const chosen = canCut ? placement : "breather";
  const swap = mode === "swap";

  const options: {
    value: NewScenePlacement;
    title: string;
    detail: string;
    disabled?: boolean;
  }[] = [
    {
      value: "here",
      title: "Starts here",
      detail: canCut
        ? `Beats 1–${beatIndex} stay in scene ${sceneNumber}. Beats ${beatIndex + 1}–${beatCount} move to the new scene.`
        : "Put your cursor in a later beat to start a scene there.",
      disabled: !canCut,
    },
    {
      value: "breather",
      title: `Breather after scene ${sceneNumber}`,
      detail: "The photo holds on its own, no text.",
    },
  ];

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={swap ? "Swap photo" : "New scene"}
      eyebrow={
        swap
          ? `SC ${pad(sceneNumber)}`
          : `SC ${pad(sceneNumber)}${beatIndex !== null ? ` / BT ${pad(beatIndex + 1)}` : ""}`
      }
    >
      <fieldset className="mb-5">
        <legend className="mb-2 type-label text-ink-muted">
          The story&apos;s photos
        </legend>
        <div className="grid grid-cols-4 gap-2">
          <label
            className={`flex aspect-square flex-col items-center justify-center gap-1 rounded-sm border border-border-strong bg-surface-alt px-1 text-center text-ink-muted has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${adding ? "cursor-progress" : "cursor-pointer hover:text-ink"}`}
          >
            <input
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              disabled={!!adding}
              aria-label="Add photos from your camera roll"
              onChange={(event) => {
                const files = Array.from(event.target.files ?? []);
                event.target.value = "";
                void addFromCameraRoll(files);
              }}
            />
            {adding ? (
              <span aria-live="polite" className="type-label-small">
                Adding {adding.done + 1} of {adding.total}
              </span>
            ) : (
              <>
                <PlusIcon />
                <span className="type-label-small">Add</span>
              </>
            )}
          </label>
          {/* Newest first, like a camera roll. */}
          {[...media].reverse().map((m) => {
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
          })}
        </div>
        {addNote && (
          <p role="status" className="mt-2 type-ui-small text-ink-muted">
            {addNote}
          </p>
        )}
      </fieldset>

      {!swap && (
        <fieldset className="mb-5 flex flex-col gap-2.5">
          <legend className="sr-only">Where the new scene goes</legend>
          {options.map((option) => {
            const checked = chosen === option.value;
            return (
              <label
                key={option.value}
                className={`flex gap-3 rounded-md p-3.5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${option.disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"} ${checked ? "border-[1.5px] border-accent bg-accent/8" : "border border-control"}`}
              >
                <input
                  type="radio"
                  name="placement"
                  className="sr-only"
                  checked={checked}
                  disabled={option.disabled}
                  onChange={() => setPlacement(option.value)}
                />
                <span
                  aria-hidden
                  className={`mt-0.5 size-[18px] shrink-0 ${checked ? "bg-accent" : "border-2 border-draft"}`}
                />
                <span>
                  <span className="block type-ui-button">{option.title}</span>
                  <span className="mt-1 block type-ui-small text-ink-muted">
                    {option.detail}
                  </span>
                  {option.value === "here" && canCut && (
                    <span
                      aria-hidden
                      className="mt-2.5 flex items-center gap-1"
                    >
                      {Array.from({ length: beatCount }, (_, i) => (
                        <span key={i} className="flex items-center gap-1">
                          {i === beatIndex && (
                            <span className="mx-1 h-4 w-0.5 bg-accent" />
                          )}
                          <span
                            className={`h-1.5 w-5 ${i >= beatIndex ? "bg-accent" : "bg-draft"}`}
                          />
                        </span>
                      ))}
                    </span>
                  )}
                </span>
              </label>
            );
          })}
        </fieldset>
      )}

      <Button
        size="page"
        className="w-full"
        disabled={!mediaId}
        onClick={() => {
          if (!mediaId) return;
          if (swap) onSwap?.(mediaId);
          else onNewScene?.(mediaId, chosen);
        }}
      >
        {!mediaId ? "Pick a photo" : swap ? "Swap photo" : "Add scene"}
      </Button>
    </Sheet>
  );
}
