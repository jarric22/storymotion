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
import { estimateSceneMs, MOTION } from "@/lib/story/motion";
import { openingPassage } from "@/lib/story/opening";
import { sceneScrim } from "@/lib/story/scrim";
import {
  sceneKind,
  scenePace,
  storySongs,
  type Story,
  type TextPosition,
} from "@/lib/story/types";
import { StoryCover } from "./StoryCover";
import { StoryProgress } from "./StoryProgress";

const COVER = MOTION.cover;

/** The opening sits low and left, over the darkening, above the brand row. */
const OPENING_POSITION: TextPosition = {
  phone: { v: "bottom", h: "left" },
  desktop: { v: "bottom", h: "left" },
};

/** How long the story plays, in whole minutes (at least one). */
function playMinutes(story: Story): number {
  const ms = story.scenes
    .filter((scene) => sceneKind(scene) === "scene")
    .reduce(
      (sum, scene) => sum + estimateSceneMs(scene, scenePace(story, scene)),
      0
    );
  return Math.max(1, Math.round(ms / 60_000));
}

/**
 * A story at rest in another site's page, the "cover player" (Riff's
 * edition, under the piece's own title and byline; Claude Design → Antenna ×
 * Riff, option 1). The story's opening passage (`openingPassage`) low on the
 * photo it starts on, which breathes (in, then back out, endlessly); the
 * story's progress bars along the top; a round play button in the middle;
 * "Read with antenna" and how long it plays along the bottom, over the
 * colour bars. Each time it comes into view (half of it, after being fully
 * out of view) the passage types out again (fades in, for a story that
 * fades). A story with no writing shows its title page instead. One photo
 * and none of the reader load; the site's own tap opens the whole story
 * from its start. The breathing rests while off screen; reduced motion:
 * the passage shown whole, nothing moves.
 */
export function MovingCover({ story }: { story: Story }) {
  const reduced = usePrefersReducedMotion();
  const opening = openingPassage(story);
  const scene = opening ? story.scenes[opening.scene] : null;
  const media = getMedia(story, scene ? scene.mediaId : story.coverMediaId);
  const font = story.settings.beatFont;
  const typed = !!scene && scenePace(story, scene) === "typer";
  const scored = storySongs(story).length > 0;

  const root = useRef<HTMLElement>(null);
  const breathe = useRef<HTMLDivElement>(null);
  /** The passage is on screen; each showing is a new `run`, typed afresh. */
  const showing = useRef(false);
  const [shown, setShown] = useState(false);
  const [run, setRun] = useState(0);
  const passageKey = `opening-${run}`;

  const typing = shown && typed && !reduced;
  const typer = useTyper(opening?.text ?? "", passageKey, typing);
  const shownChars = typing ? typer.revealed : (opening?.text.length ?? 0);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const breathing =
      !reduced && breathe.current
        ? breathe.current.animate(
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
        : null;
    // The host page's view, even framed: rest while scrolled away; show the
    // passage again once half the cover is back after it was fully gone.
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) breathing?.play();
        else breathing?.pause();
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
      breathing?.cancel();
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
            position={OPENING_POSITION}
          />
          {/* Darker toward the bottom, for the passage and the brand row. */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-linear-to-t from-bg-sunken/90 via-bg-sunken/30 via-55% to-transparent"
          />
          <StoryProgress story={story} scene={opening.scene} beat={0} visible />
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

      {/* A column: the play button centred in the room above the opening
          (however many lines it runs to), the opening, then the brand row.
          The site's own button over the frame does the tapping. */}
      <div className="pointer-events-none absolute inset-0 flex flex-col px-4 pt-8 pb-5 text-ink">
        <div className="flex flex-1 items-center justify-center">
          <span
            aria-hidden
            className="flex size-16 items-center justify-center rounded-full bg-bg-sunken/55 ring-[1.5px] ring-ink/60 ring-inset"
          >
            <PlayIcon />
          </span>
        </div>

        {opening && (
          // The story's beat font at the essay's size (a cover, not a page).
          <p
            key={passageKey}
            className={`mb-4 ${BEAT_FONTS[font].family} type-essay whitespace-pre-line text-shadow-beat`}
            style={{
              opacity: shown ? 1 : 0,
              transition: typed
                ? undefined
                : `opacity ${MOTION.beatInMs}ms ${MOTION.ease.out}`,
            }}
          >
            <span aria-hidden>
              {opening.text.slice(0, shownChars)}
              {/* The untyped rest holds its place, so nothing moves. */}
              <span className="opacity-0">
                {opening.text.slice(shownChars)}
              </span>
            </span>
            <span className="sr-only">{opening.text}</span>
          </p>
        )}

        <div aria-hidden className="flex items-baseline justify-between gap-3">
          <span className="inline-flex items-baseline gap-[0.45em] type-ui-body whitespace-nowrap">
            {/* The ears reach above the line; the TV sits on the baseline. */}
            <AntennaMark className="relative top-[0.3em] -mt-[0.84em]" />
            <span className="font-medium">Read with</span>
            <span className="font-display">antenna</span>
          </span>
          <span className="type-label-small whitespace-nowrap text-ink-soft">
            {scored && "♪ SCORED · "}
            {playMinutes(story)} MIN
          </span>
        </div>
      </div>
      <ColorBars className="absolute inset-x-0 bottom-0" />
    </main>
  );
}
