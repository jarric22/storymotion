"use client";

import { useEffect, useRef, useState } from "react";
import { Scrim } from "@/components/scene/Scrim";
import { ScenePhoto } from "@/components/scene/ScenePhoto";
import { AntennaMark } from "@/components/landing/Wordmark";
import { ColorBars } from "@/components/ui/ColorBars";
import { PlayIcon } from "@/components/ui/icons";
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
 * (scanlines, a rolling band, the tube's darker edges) and Antenna's own
 * marks (the colour bars along the top; the mark and a play button along
 * the bottom, so it's plainly a thing to play). Each
 * time it comes into view (half of it, after being fully out of view) the
 * passage types out again (fades in, for a story that fades) and holds. A
 * story with no writing shows its title page instead. One photo and none
 * of the reader load; the site's own tap opens the whole story from its
 * start. Everything rests while off screen; reduced motion: the passage
 * shown whole, nothing moves.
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
  /** The passage is on screen; each showing is a new `run`, typed afresh. */
  const showing = useRef(false);
  const [shown, setShown] = useState(false);
  const [run, setRun] = useState(0);
  const passageKey = `opening-${run}`;

  const typing = shown && typed && !reduced;
  const typer = useTyper(opening?.text ?? "", passageKey, typing);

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
    // The host page's view, even framed: rest while scrolled away; show the
    // passage again once half the cover is back after it was fully gone.
    const observer = new IntersectionObserver(
      ([entry]) => {
        for (const a of animations) {
          if (entry.isIntersecting) a.play();
          else a.pause();
        }
        if (entry.intersectionRatio >= 0.5 && !showing.current) {
          showing.current = true;
          setRun((r) => r + 1);
          setShown(true);
        } else if (!entry.isIntersecting && showing.current && !reduced) {
          showing.current = false;
          setShown(false);
        }
      },
      { threshold: [0, 0.5] }
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      for (const a of animations) a.cancel();
    };
  }, [reduced]);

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
          {/* Kept clear of the Antenna bar along the bottom. */}
          <div className="absolute inset-x-0 top-0 bottom-6">
            <BeatOverlay
              beatId={passageKey}
              text={opening.text}
              revealed={typing ? typer.revealed : undefined}
              visible={shown}
              rise={!typed}
              font={font}
              position={sceneTextPosition(story, scene)}
            />
          </div>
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
        </>
      )}

      {/* Antenna's: the colour bars across the screen's top edge, and a bar
          along the bottom naming the edition and inviting the tap (the
          site's own button over the frame does the tapping). */}
      <ColorBars className="absolute inset-x-0 top-0" />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between gap-3 bg-linear-to-t from-bg-sunken/80 to-transparent px-4 pt-8 pb-4"
      >
        {/* The mark alone, sized by the heading style (it's set in em). */}
        <span className="flex type-ui-heading text-ink">
          <AntennaMark />
        </span>
        {/* Play, as the reader's own round-the-photo buttons (auto-play). */}
        <span className="flex size-11 items-center justify-center rounded-sm bg-bg/50 text-ink backdrop-blur-sm">
          <PlayIcon />
        </span>
      </div>
    </main>
  );
}
