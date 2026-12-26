"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { ScenePhoto } from "@/components/scene/ScenePhoto";
import { AntennaMark } from "@/components/landing/Wordmark";
import { ColorBars } from "@/components/ui/ColorBars";
import { PlayIcon } from "@/components/ui/icons";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { focalPosition } from "@/lib/story/focal";
import { mediaUrl } from "@/lib/story/media";
import { MOTION } from "@/lib/story/motion";
import type { Media } from "@/lib/story/types";

const COVER = MOTION.cover;

/**
 * A story at rest in another site's page, the "cover player" (Riff's
 * edition, under the piece's own title and byline; Claude Design → Antenna ×
 * Riff, option 1). The story's cover photo, breathing (in, then back out,
 * endlessly), under faint broadcast scanlines, a lighter band rolling
 * down and a vignette; its title top left; a round play button in the middle;
 * along the bottom, over the colour bars, "Read with" and the Antenna mark,
 * and the song's cover art. No words of the story; the story
 * itself opens on a tap (the site's own button over the frame), from
 * its start. One photo and none of the reader load. The breathing rests
 * while off screen, and so does the band; reduced motion: still. In a wide
 * frame (`wide-frame:`, a desktop column) everything but the photo grows.
 */
export function MovingCover({
  title,
  cover: media,
  artwork,
  inline = false,
}: {
  title: string;
  /** The story's cover photo (`getCover`). */
  cover: Media;
  /** The first song's cover art, if any. */
  artwork?: string;
  /** Fills the box around it instead of the window: on one of Antenna's own
   * pages (the pitch page), not in a frame. */
  inline?: boolean;
}) {
  const Root = inline ? "div" : "main";
  const reduced = usePrefersReducedMotion();

  const root = useRef<HTMLDivElement>(null);
  const breathe = useRef<HTMLDivElement>(null);
  const roll = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = root.current;
    const photo = breathe.current;
    const band = roll.current;
    if (reduced || !element || !photo || !band) return;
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
    const rolling = band.animate(
      [{ transform: "translateY(-100%)" }, { transform: "translateY(400%)" }],
      { duration: COVER.rollMs, iterations: Infinity }
    );
    const animations = [breathing, rolling];
    // The host page's view, even framed: rest while scrolled away.
    const observer = new IntersectionObserver(([entry]) => {
      for (const a of animations) {
        if (entry.isIntersecting) a.play();
        else a.pause();
      }
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      for (const a of animations) a.cancel();
    };
  }, [reduced]);

  return (
    <Root
      ref={root}
      className={`${inline ? "absolute" : "fixed"} inset-0 overflow-hidden bg-bg-sunken select-none`}
      aria-label={inline ? undefined : title}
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
      {/* Broadcast scanlines, on the photo, under everything else. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: `repeating-linear-gradient(to bottom, transparent 0, transparent ${COVER.scanlineGapPx - 1}px, var(--color-bg-sunken) ${COVER.scanlineGapPx - 1}px, var(--color-bg-sunken) ${COVER.scanlineGapPx}px)`,
          opacity: COVER.scanlineOpacity,
        }}
      />
      {/* A lighter band rolling down the photo, under everything else. */}
      <div
        ref={roll}
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-1/4"
        style={{
          background: `linear-gradient(to bottom, transparent, color-mix(in srgb, var(--color-ink) ${COVER.rollOpacity * 100}%, transparent), transparent)`,
          transform: "translateY(-100%)",
        }}
      />
      {/* A vignette: darker edges and corners, for the title, the
          "Read with" row and the art that sit in them. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(ellipse at center, transparent 50%, color-mix(in srgb, var(--color-bg-sunken) ${COVER.vignette * 100}%, transparent) 100%)`,
        }}
      />
      {/* Darker toward the bottom, for the row along it. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-linear-to-t from-bg-sunken/80 via-bg-sunken/10 via-40% to-transparent"
      />

      {/* Play: the site's own button over the frame does the tapping. */}
      <span
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-1/2 flex size-13 -translate-1/2 items-center justify-center rounded-full bg-bg-sunken/55 text-ink ring-[1.5px] ring-ink/60 ring-inset wide-frame:size-16 wide-frame:[&_svg]:size-6"
      >
        <PlayIcon />
      </span>

      {/* The title, top left, over a light darkening from the top. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-1/3 bg-linear-to-b from-bg-sunken/60 to-transparent"
      />
      <p
        aria-hidden
        className="pointer-events-none absolute inset-x-4 top-4 line-clamp-2 type-display-header text-ink text-shadow-beat wide-frame:inset-x-6 wide-frame:top-6 wide-frame:type-display-page"
      >
        {title}
      </p>

      {/* Along the bottom: "Read with" Antenna and the song. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-4 bottom-5 text-ink wide-frame:inset-x-6 wide-frame:bottom-7"
      >
        {/* The bottom of READ WITH lines up with the bottom of the art. */}
        <div className="flex items-end justify-between gap-3">
          {/* READ WITH (the label face, grey), then the logo: the mark
              alone, sized by the small UI style (it's set in em). Only the
              label sets the row's height, so its bottom is the row's. */}
          <span className="inline-flex items-center gap-2 whitespace-nowrap">
            <span className="type-label leading-none text-ink-soft">
              Read with
            </span>
            {/* A zero-height holder: the mark hangs centred on the label's
                middle without making the line taller. */}
            <span className="flex h-0 items-center type-ui-small wide-frame:type-ui-body">
              {/* Raised so the TV's middle line (66% down the mark, under
                  the ears) sits level with the label, not the mark's middle. */}
              <AntennaMark className="relative -top-[0.25em]" />
            </span>
          </span>
          {/* The song's cover art, when it has one; otherwise nothing. */}
          {artwork && (
            <Image
              src={mediaUrl(artwork)}
              alt=""
              width={72}
              height={72}
              sizes="(min-width: 35rem) 72px, 48px"
              className="size-12 shrink-0 rounded-sm wide-frame:size-18"
            />
          )}
        </div>
      </div>
      <ColorBars className="absolute inset-x-0 bottom-0" />
    </Root>
  );
}
