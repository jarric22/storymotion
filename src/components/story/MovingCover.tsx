"use client";

import { useEffect, useRef, useState } from "react";
import { Scrim } from "@/components/scene/Scrim";
import { ScenePhoto } from "@/components/scene/ScenePhoto";
import { TvStatic } from "@/components/landing/TvStatic";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { useTyper } from "@/hooks/useTyper";
import { BEAT_FONTS } from "@/lib/story/beat-fonts";
import { focalPosition } from "@/lib/story/focal";
import { getMedia } from "@/lib/story/media";
import { MOTION } from "@/lib/story/motion";
import { openingPassage } from "@/lib/story/opening";
import { sceneScrim } from "@/lib/story/scrim";
import { scenePace, sceneTextPosition, type Story } from "@/lib/story/types";
import { BeatOverlay } from "./BeatOverlay";
import { StoryCover } from "./StoryCover";

const COVER = MOTION.cover;

/**
 * A story at rest in another site's page (Riff's edition, under the
 * piece's own title and byline): its opening on a screen that's on. The
 * opening passage (`openingPassage`) over the photo it starts on, which
 * breathes (in, then back out, endlessly); a broadcast look over it
 * (scanlines, a rolling band, the tube's darker edges, a Watch mark). The
 * first time it comes into view it tunes in through TV static, then the
 * passage types out (fades in, for a story that fades) and holds. A story
 * with no writing shows its title page instead. One photo and none of the
 * reader load; the site's own tap opens the whole story from its start.
 * Everything rests while off screen; reduced motion: no static, the
 * passage shown whole, nothing moves.
 */
export function MovingCover({
  story,
  look = true,
}: {
  story: Story;
  /** The broadcast look; off shows the picture clean (to compare). */
  look?: boolean;
}) {
  const reduced = usePrefersReducedMotion();
  const opening = openingPassage(story);
  const scene = opening ? story.scenes[opening.scene] : null;
  const media = getMedia(story, scene ? scene.mediaId : story.coverMediaId);
  const font = story.settings.beatFont;
  const typed = !!scene && scenePace(story, scene) === "typer";

  const root = useRef<HTMLElement>(null);
  const breathe = useRef<HTMLDivElement>(null);
  const roll = useRef<HTMLDivElement>(null);
  /** Tuned in once: the static has played and the passage may start. */
  const tunedIn = useRef(false);
  const [tuning, setTuning] = useState(false);
  const [started, setStarted] = useState(false);

  const typing = started && typed && !reduced;
  const typer = useTyper(opening?.text ?? "", "opening", typing);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const animations: Animation[] = [];
    if (!reduced && breathe.current) {
      animations.push(
        breathe.current.animate(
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
    }
    if (!reduced && roll.current) {
      animations.push(
        roll.current.animate(
          [
            { transform: "translateY(-100%)" },
            { transform: "translateY(400%)" },
          ],
          { duration: COVER.rollMs, iterations: Infinity }
        )
      );
    }
    let tuneTimer: ReturnType<typeof setTimeout> | undefined;
    // The host page's view, even framed: rest while scrolled away, and
    // tune in the first time it's seen.
    const observer = new IntersectionObserver(([entry]) => {
      for (const a of animations) {
        if (entry.isIntersecting) a.play();
        else a.pause();
      }
      if (!entry.isIntersecting || tunedIn.current) return;
      tunedIn.current = true;
      if (reduced || !look) {
        setStarted(true);
        return;
      }
      setTuning(true);
      tuneTimer = setTimeout(() => {
        setTuning(false);
        setStarted(true);
      }, COVER.tuneInMs);
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      clearTimeout(tuneTimer);
      for (const a of animations) a.cancel();
    };
  }, [reduced, look]);

  return (
    <main
      ref={root}
      className={`${BEAT_FONTS[font].variable} fixed inset-0 overflow-hidden bg-bg-sunken select-none`}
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

      {scene && opening ? (
        <>
          <Scrim
            strength={sceneScrim(media, scene)}
            position={sceneTextPosition(story, scene)}
          />
          <BeatOverlay
            beatId="opening"
            text={opening.text}
            revealed={typing ? typer.revealed : undefined}
            visible={started}
            rise={!typed}
            font={font}
            position={sceneTextPosition(story, scene)}
          />
        </>
      ) : (
        // No writing at all: the title page stands in.
        <StoryCover
          story={story}
          visible
          coverMedia={media}
          photoDrawn
          // Its photo is drawn (and moved) here.
          reducedMotion
          prompt={false}
        />
      )}

      {look && (
        <>
          {/* Scanlines. */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage: `repeating-linear-gradient(to bottom, transparent 0, transparent ${COVER.scanlineGapPx - 1}px, var(--color-bg-sunken) ${COVER.scanlineGapPx - 1}px, var(--color-bg-sunken) ${COVER.scanlineGapPx}px)`,
              opacity: COVER.scanlineOpacity,
            }}
          />
          {/* A lighter band rolling down the screen. */}
          <div
            ref={roll}
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-1/4"
            style={{
              background: `linear-gradient(to bottom, transparent, color-mix(in srgb, var(--color-ink) ${COVER.rollOpacity * 100}%, transparent), transparent)`,
              transform: "translateY(-100%)",
            }}
          />
          {/* The tube's darker edges. */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0"
            style={{
              background: `radial-gradient(ellipse at center, transparent 55%, color-mix(in srgb, var(--color-bg-sunken) ${COVER.vignette * 100}%, transparent) 100%)`,
            }}
          />
          {/* Watch: the site's own button over the frame does the tapping. */}
          <p
            aria-hidden
            className="pointer-events-none absolute top-3 left-3 flex h-8 items-center gap-2 rounded-sm bg-bg/50 px-3 type-label text-ink backdrop-blur-sm"
          >
            <span>▶</span> Watch
          </p>
          <TvStatic on={tuning} />
        </>
      )}
    </main>
  );
}
