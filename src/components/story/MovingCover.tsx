"use client";

import { useEffect, useRef } from "react";
import { ScenePhoto } from "@/components/scene/ScenePhoto";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { focalPosition } from "@/lib/story/focal";
import { getMedia } from "@/lib/story/media";
import { MOTION } from "@/lib/story/motion";
import type { Story } from "@/lib/story/types";
import { StoryCover } from "./StoryCover";

const COVER = MOTION.cover;

/** Uneven lamp dips (share of `COVER.flicker`), so it never reads as a beat. */
const FLICKER = [0, 0.55, 0.15, 1, 0.3, 0.8, 0.1, 0.45, 0];
/** Where the gate wanders (share of `COVER.weavePx`), back home at the end. */
const WEAVE = [
  [0, 0],
  [0.6, -0.4],
  [-0.3, 0.8],
  [0.9, 0.2],
  [-0.7, -0.5],
  [0, 0],
];

/**
 * A tile of film grain: each pixel a little lighter or darker, never a grey
 * veil (half the speckles are white, half black, mostly see-through).
 */
function grainTile(size: number): string {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) return "";
  const image = context.createImageData(size, size);
  const pixels = new Uint32Array(image.data.buffer);
  for (let i = 0; i < pixels.length; i++) {
    const light = Math.random() < 0.5 ? 0xffffff : 0x000000;
    const alpha = (Math.random() * 255) | 0;
    // ABGR, little-endian.
    pixels[i] = (alpha << 24) | light;
  }
  context.putImageData(image, 0, 0);
  return canvas.toDataURL("image/png");
}

/**
 * A story's title page on its own, alive: the cover photo breathing (in,
 * then back out, endlessly) under the title and byline, with a film look
 * (grain, vignette, a lamp's flicker, gate weave). Nothing else loads: no
 * tap-through, no song, no other photos. The stand-in another site shows
 * at rest (Riff's edition, in the piece); a tap there opens the whole
 * story, which starts on this same page. Everything pauses while it's off
 * screen; reduced motion keeps it still (grain and vignette only).
 */
export function MovingCover({
  story,
  film = true,
}: {
  story: Story;
  /** The film look; off shows the photo clean (to compare). */
  film?: boolean;
}) {
  const reduced = usePrefersReducedMotion();
  const cover = getMedia(story, story.coverMediaId);
  const coverIsFirstPhoto = story.scenes[0].mediaId === story.coverMediaId;
  const focal = focalPosition(cover.focal);

  const root = useRef<HTMLElement>(null);
  const breathe = useRef<HTMLDivElement>(null);
  const weave = useRef<HTMLDivElement>(null);
  const flicker = useRef<HTMLDivElement>(null);
  const grain = useRef<HTMLDivElement>(null);

  // Drawn once, in the browser, straight onto the grain layer.
  useEffect(() => {
    const layer = grain.current;
    if (film && layer) {
      layer.style.backgroundImage = `url(${grainTile(COVER.grainTilePx)})`;
    }
  }, [film]);

  useEffect(() => {
    const photo = breathe.current;
    if (reduced || !photo || !root.current) return;
    const animations: Animation[] = [];
    animations.push(
      photo.animate(
        [
          { transform: `scale(${COVER.breatheFrom})` },
          { transform: `scale(${COVER.breatheTo})` },
        ],
        {
          duration: COVER.breatheMs,
          easing: "ease-in-out",
          direction: "alternate",
          iterations: Infinity,
        }
      )
    );
    if (film && weave.current && flicker.current && grain.current) {
      animations.push(
        weave.current.animate(
          WEAVE.map(([x, y]) => ({
            transform: `translate(${x * COVER.weavePx}px, ${y * COVER.weavePx}px)`,
          })),
          {
            duration: COVER.weaveMs,
            easing: "ease-in-out",
            iterations: Infinity,
          }
        ),
        flicker.current.animate(
          FLICKER.map((dip) => ({ opacity: dip * COVER.flicker })),
          { duration: COVER.flickerMs, iterations: Infinity }
        )
      );
      // The grain jumps to a new spot each frame of "film", never sliding.
      const jumps = Array.from({ length: COVER.grainFps }, () => ({
        transform: `translate(${-Math.random() * COVER.grainTilePx}px, ${-Math.random() * COVER.grainTilePx}px)`,
        easing: "steps(1, end)",
      }));
      animations.push(
        grain.current.animate(jumps, { duration: 1000, iterations: Infinity })
      );
    }
    // Rest while scrolled out of view (the host page's view, even framed).
    const observer = new IntersectionObserver(([entry]) => {
      for (const a of animations) {
        if (entry.isIntersecting) a.play();
        else a.pause();
      }
    });
    observer.observe(root.current);
    return () => {
      observer.disconnect();
      for (const a of animations) a.cancel();
    };
  }, [reduced, film]);

  return (
    <main
      ref={root}
      className="fixed inset-0 overflow-hidden bg-bg-sunken select-none"
      aria-label={story.title}
    >
      <div
        ref={breathe}
        className="absolute inset-0"
        style={{
          transform: `scale(${COVER.breatheFrom})`,
          transformOrigin: focal,
        }}
      >
        <div ref={weave} className="absolute inset-0">
          <ScenePhoto media={cover} drift={{ kind: "none" }} />
        </div>
      </div>
      {film && (
        <>
          <div
            ref={flicker}
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-bg-sunken opacity-0"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0"
            style={{
              background: `radial-gradient(ellipse at center, transparent 50%, color-mix(in srgb, var(--color-bg-sunken) ${COVER.vignette * 100}%, transparent) 100%)`,
            }}
          />
        </>
      )}
      <StoryCover
        story={story}
        visible
        // The first scene's photo darkens as that scene does; another cover
        // photo at the title page's default.
        coverMedia={coverIsFirstPhoto ? undefined : cover}
        photoDrawn
        // Its photo is drawn (and moved) here.
        reducedMotion
        // The site around it says what a tap does.
        prompt={false}
      />
      {film && (
        <div
          ref={grain}
          aria-hidden
          className="pointer-events-none absolute"
          style={{
            // A tile larger all round, so a jump never shows an edge.
            inset: -COVER.grainTilePx,
            backgroundSize: `${COVER.grainTilePx}px`,
            opacity: COVER.grainOpacity,
          }}
        />
      )}
    </main>
  );
}
