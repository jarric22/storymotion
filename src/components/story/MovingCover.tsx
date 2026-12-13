"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { ScenePhoto } from "@/components/scene/ScenePhoto";
import { AntennaMark } from "@/components/landing/Wordmark";
import { ColorBars } from "@/components/ui/ColorBars";
import { PlayIcon } from "@/components/ui/icons";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { focalPosition } from "@/lib/story/focal";
import { getMedia, mediaUrl } from "@/lib/story/media";
import { MOTION } from "@/lib/story/motion";
import { storySongs, type Story } from "@/lib/story/types";

const COVER = MOTION.cover;

/**
 * A story at rest in another site's page, the "cover player" (Riff's
 * edition, under the piece's own title and byline; Claude Design → Antenna ×
 * Riff, option 1). The story's cover photo, breathing (in, then back out,
 * endlessly); a round play button in the middle; "Read with" and the
 * Antenna mark, and the song's cover art, along the bottom, over the colour
 * bars. No words of the story: the page around it has the title, and the
 * story itself opens on a tap (the site's own button over the frame), from
 * its start. One photo and none of the reader load. The breathing rests
 * while off screen; reduced motion: still.
 */
export function MovingCover({ story }: { story: Story }) {
  const reduced = usePrefersReducedMotion();
  const media = getMedia(story, story.coverMediaId);
  const artwork = storySongs(story).find(
    (song) => song.artworkPath
  )?.artworkPath;

  const root = useRef<HTMLElement>(null);
  const breathe = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = root.current;
    const photo = breathe.current;
    if (reduced || !element || !photo) return;
    const breathing = photo.animate(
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
    );
    // The host page's view, even framed: rest while scrolled away.
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) breathing.play();
      else breathing.pause();
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      breathing.cancel();
    };
  }, [reduced]);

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
          transformOrigin: focalPosition(media.focal),
        }}
      >
        <ScenePhoto media={media} drift={{ kind: "none" }} />
      </div>
      {/* Darker toward the bottom, for the row along it. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-linear-to-t from-bg-sunken/80 via-bg-sunken/10 via-40% to-transparent"
      />

      {/* Play: the site's own button over the frame does the tapping. */}
      <span
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-1/2 flex size-16 -translate-1/2 items-center justify-center rounded-full bg-bg-sunken/55 text-ink ring-[1.5px] ring-ink/60 ring-inset"
      >
        <PlayIcon />
      </span>

      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-4 bottom-5 flex items-center justify-between gap-3 text-ink"
      >
        {/* "Read with", then the logo (the mark alone). */}
        <span className="inline-flex items-baseline gap-[0.4em] type-ui-body whitespace-nowrap">
          <span className="font-medium">Read with</span>
          {/* The ears reach above the line; the TV sits on the baseline. */}
          <AntennaMark className="relative top-[0.3em] -mt-[0.84em]" />
        </span>
        {/* The song's cover art, when it has one; otherwise nothing. */}
        {artwork && (
          <Image
            src={mediaUrl(artwork)}
            alt=""
            width={32}
            height={32}
            sizes="32px"
            className="size-8 shrink-0 rounded-sm"
          />
        )}
      </div>
      <ColorBars className="absolute inset-x-0 bottom-0" />
    </main>
  );
}
