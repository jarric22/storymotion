"use client";

import Image from "next/image";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { focalPosition } from "@/lib/story/focal";
import { mediaUrl } from "@/lib/story/media";
import type { Media } from "@/lib/story/types";

export type PhotoPlacement = "replace" | "new-scene" | "breather";

/**
 * "Where does this photo go?" (Broadcast → Add photo): pick one of the
 * story's photos, then replace the scene's photo, start a new scene at the
 * current beat, or add a breather after the scene.
 */
export function PhotoSheet({
  open,
  onClose,
  media,
  sceneNumber,
  currentMediaId,
  beatCount,
  beatIndex,
  onPlace,
}: {
  open: boolean;
  onClose: () => void;
  media: Media[];
  sceneNumber: number;
  currentMediaId: string;
  beatCount: number;
  /** The active beat's index in the scene, or null for none. */
  beatIndex: number | null;
  onPlace: (mediaId: string, placement: PhotoPlacement) => void;
}) {
  const [mediaId, setMediaId] = useState<string | null>(null);
  const canCut = beatIndex !== null && beatIndex > 0;
  const [placement, setPlacement] = useState<PhotoPlacement>(
    canCut ? "new-scene" : "replace"
  );
  const chosen = canCut || placement !== "new-scene" ? placement : "replace";

  const options: {
    value: PhotoPlacement;
    title: string;
    detail: string;
    disabled?: boolean;
  }[] = [
    {
      value: "replace",
      title: `Replace scene ${sceneNumber}'s photo`,
      detail:
        beatCount === 1
          ? "Its beat stays where it is."
          : `All ${beatCount} beats stay where they are.`,
    },
    {
      value: "new-scene",
      title: "New scene starts here",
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
      title="Where does this photo go?"
      eyebrow={`CURRENT · SC ${String(sceneNumber).padStart(2, "0")}${beatIndex !== null ? ` / BT ${String(beatIndex + 1).padStart(2, "0")}` : ""}`}
    >
      <fieldset className="mb-5">
        <legend className="mb-2 type-label text-ink-muted">
          The story&apos;s photos
        </legend>
        <div className="grid grid-cols-4 gap-2">
          {media.map((m) => {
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
        <p className="mt-2 type-ui-small text-ink-muted">
          Adding new photos from your camera roll is coming next.
        </p>
      </fieldset>

      <fieldset className="mb-5 flex flex-col gap-2.5">
        <legend className="sr-only">Where it goes</legend>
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
                {option.value === "new-scene" && canCut && (
                  <span aria-hidden className="mt-2.5 flex items-center gap-1">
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

      <Button
        size="page"
        className="w-full"
        disabled={!mediaId}
        onClick={() => mediaId && onPlace(mediaId, chosen)}
      >
        {mediaId ? "Place photo" : "Pick a photo"}
      </Button>
    </Sheet>
  );
}
