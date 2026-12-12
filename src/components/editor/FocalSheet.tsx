"use client";

import Image from "next/image";
import { type KeyboardEvent, type PointerEvent, useRef } from "react";
import { Sheet } from "@/components/ui/Sheet";
import { focalPosition } from "@/lib/story/focal";
import { mediaUrl } from "@/lib/story/media";
import type { FocalPoint, Media } from "@/lib/story/types";

const STEP = 0.02;

/**
 * Set a photo's focal point: drag the dot on the whole photo and watch the
 * phone and desktop crops update side by side. One point serves both
 * screens: phones crop the sides, desktops the top and bottom.
 */
export function FocalSheet({
  open,
  onClose,
  media,
  focal,
  sceneNumber,
  place,
  onChange,
}: {
  open: boolean;
  onClose: () => void;
  media: Media;
  focal: FocalPoint;
  sceneNumber?: number;
  /** In place of "SC 01": where this photo is, e.g. "TITLE PAGE". */
  place?: string;
  onChange: (focal: FocalPoint) => void;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const src = mediaUrl(media.storagePath);
  const position = focalPosition(focal);

  const moveTo = (event: PointerEvent) => {
    const rect = frame.current?.getBoundingClientRect();
    if (!rect) return;
    onChange({
      x: (event.clientX - rect.left) / rect.width,
      y: (event.clientY - rect.top) / rect.height,
    });
  };

  const onKey = (event: KeyboardEvent) => {
    const delta: Record<string, [number, number]> = {
      ArrowLeft: [-STEP, 0],
      ArrowRight: [STEP, 0],
      ArrowUp: [0, -STEP],
      ArrowDown: [0, STEP],
    };
    const d = delta[event.key];
    if (!d) return;
    event.preventDefault();
    onChange({ x: focal.x + d[0], y: focal.y + d[1] });
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Focal point"
      eyebrow={`${place ?? `SC ${String(sceneNumber ?? 1).padStart(2, "0")}`} · WHAT STAYS IN VIEW`}
    >
      <div
        ref={frame}
        className="relative mx-auto touch-none overflow-hidden rounded-sm bg-bg-sunken select-none"
        style={{
          aspectRatio: `${media.width} / ${media.height}`,
          // Full width, but never taller than 40% of the screen.
          width: `min(100%, calc(40svh * ${media.width / media.height}))`,
        }}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          moveTo(event);
        }}
        onPointerMove={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            moveTo(event);
          }
        }}
      >
        <Image
          src={src}
          alt={media.alt}
          fill
          sizes="(max-width: 448px) 100vw, 448px"
          className="pointer-events-none object-contain"
          draggable={false}
        />
        <button
          type="button"
          onKeyDown={onKey}
          aria-label={`Focal point: ${Math.round(focal.x * 100)}% across, ${Math.round(focal.y * 100)}% down. Arrow keys move it.`}
          className="absolute size-7 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ink bg-accent/40 shadow-float focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          style={{ left: `${focal.x * 100}%`, top: `${focal.y * 100}%` }}
        />
      </div>
      <p className="mt-2 mb-4 type-ui-small text-ink-muted">
        Drag to the part of the photo that matters most.
      </p>

      <div className="flex items-end justify-center gap-4">
        <figure className="flex flex-col items-center gap-1.5">
          <div className="relative aspect-[9/19.5] w-20 overflow-hidden rounded-sm border border-control">
            <Image
              src={src}
              alt=""
              fill
              sizes="80px"
              className="object-cover"
              style={{ objectPosition: position }}
            />
          </div>
          <figcaption className="type-label text-ink-muted">Phone</figcaption>
        </figure>
        <figure className="flex flex-col items-center gap-1.5">
          <div className="relative aspect-[16/10] w-52 overflow-hidden rounded-sm border border-control">
            <Image
              src={src}
              alt=""
              fill
              sizes="208px"
              className="object-cover"
              style={{ objectPosition: position }}
            />
          </div>
          <figcaption className="type-label text-ink-muted">Desktop</figcaption>
        </figure>
      </div>
    </Sheet>
  );
}
