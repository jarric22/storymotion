"use client";

import Image from "next/image";
import { memo, useEffect, useRef } from "react";
import { focalPosition } from "@/lib/story/focal";
import { scenePhotoProps } from "@/lib/story/preload";
import type { Media } from "@/lib/story/types";

/** How a photo drifts: over time (Slide) or with scroll progress (Scroll). */
export type Drift =
  | { kind: "time"; durationMs: number; scale: number }
  | { kind: "progress"; value: number; scale: number }
  | { kind: "none" };

/** After the expected scene length, keep creeping so a photo never freezes. */
const OVERRUN_MS = 60_000;
const OVERRUN_EXTRA_SCALE = 0.04;

interface ScenePhotoProps {
  media: Media;
  drift: Drift;
}

/**
 * A full-bleed scene photo, cropped around its focal point and drifting
 * toward it. Time drift starts when the photo mounts and never restarts while
 * it stays mounted, through all its beats and its own dissolve out.
 */
function ScenePhotoView({ media, drift }: ScenePhotoProps) {
  const imgRef = useRef<HTMLImageElement>(null);
  const position = focalPosition(media.focal);

  const timeDuration = drift.kind === "time" ? drift.durationMs : null;
  const timeScale = drift.kind === "time" ? drift.scale : null;

  useEffect(() => {
    const img = imgRef.current;
    if (!img || timeDuration === null || timeScale === null) return;
    const total = timeDuration + OVERRUN_MS;
    const animation = img.animate(
      [
        { transform: "scale(1)", offset: 0 },
        { transform: `scale(${timeScale})`, offset: timeDuration / total },
        { transform: `scale(${timeScale + OVERRUN_EXTRA_SCALE})`, offset: 1 },
      ],
      { duration: total, easing: "linear", fill: "forwards" }
    );
    return () => animation.cancel();
    // Only a change of photo or drift settings restarts the drift.
  }, [media.id, timeDuration, timeScale]);

  const progressTransform =
    drift.kind === "progress"
      ? `scale(${1 + (drift.scale - 1) * drift.value})`
      : undefined;

  return (
    <Image
      ref={imgRef}
      {...scenePhotoProps(media)}
      alt={media.alt}
      loading="eager"
      draggable={false}
      className="object-cover select-none"
      style={{
        objectPosition: position,
        transformOrigin: position,
        transform: progressTransform,
        willChange: drift.kind === "none" ? undefined : "transform",
      }}
    />
  );
}

/** Two drifts that move the photo the same way. */
function sameDrift(a: Drift, b: Drift): boolean {
  if (a.kind !== b.kind) return false;
  if (a.kind === "time" && b.kind === "time") {
    return a.durationMs === b.durationMs && a.scale === b.scale;
  }
  if (a.kind === "progress" && b.kind === "progress") {
    return a.value === b.value && a.scale === b.scale;
  }
  return true;
}

/**
 * Memoized: its parents re-render often (Slide on every typed letter) and
 * hand it a new `drift` object each time; the photo only changes when its
 * media or how it drifts does.
 */
export const ScenePhoto = memo(
  ScenePhotoView,
  (a, b) => a.media === b.media && sameDrift(a.drift, b.drift)
);
