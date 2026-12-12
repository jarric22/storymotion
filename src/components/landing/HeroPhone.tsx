"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { ColorBars } from "@/components/ui/ColorBars";
import { MusicIcon } from "@/components/ui/icons";
import { BEAT_FONTS } from "@/lib/story/beat-fonts";
import type { FeaturedStory } from "@/lib/story/featured";
import { focalPosition } from "@/lib/story/focal";
import { mediaUrl } from "@/lib/story/media";
import { MOTION } from "@/lib/story/motion";
import { Wordmark } from "./Wordmark";

/** How long each scene holds before the next dissolves in. */
const HOLD_MS = 4200;
/** How long a scene drifts while it's on (a little past its hold). */
const DRIFT_MS = 6000;

/** Does the visitor ask for less motion? */
function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return reduced;
}

/**
 * The landing page's phone (DESIGN-SYSTEM.md → Landing): the example story
 * playing as readers meet it. Its first scenes dissolve into each other
 * every few seconds, each photo drifting slowly at its focal point, the
 * scene's first line fading in over the darkening in the story's font,
 * progress bars along the top, and the song note when it's scored. Paused
 * while the tab is hidden; no drift with reduced motion. Without an
 * example (none Live), a dark screen with the colour bars and wordmark.
 */
export function HeroPhone({ story }: { story: FeaturedStory | null }) {
  const reduced = useReducedMotion();
  const [at, setAt] = useState(0);
  const scenes = story?.scenes ?? [];

  useEffect(() => {
    if (scenes.length < 2) return;
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") {
        setAt((i) => (i + 1) % scenes.length);
      }
    }, HOLD_MS);
    return () => clearInterval(timer);
  }, [scenes.length]);

  const font = BEAT_FONTS[story?.beatFont ?? "plex-sans"];

  return (
    <div
      role="img"
      aria-label={
        story
          ? `${story.title}, playing on a phone: photos dissolve into each other while lines of the story appear over them`
          : "A Storymotion story on a phone"
      }
      className={`${font.variable} relative h-[620px] w-[300px] shrink-0 overflow-hidden rounded-[36px] bg-bg-sunken shadow-float ring-8 ring-surface outline outline-1 outline-control`}
    >
      {!scenes.length && (
        <div className="absolute inset-0 flex flex-col">
          <ColorBars />
          <div className="flex flex-1 items-center justify-center text-ink">
            <Wordmark />
          </div>
        </div>
      )}

      {scenes.map((scene, i) => {
        const on = i === at;
        const position = focalPosition({ x: scene.focalX, y: scene.focalY });
        return (
          <div
            key={`${scene.storagePath}-${i}`}
            aria-hidden
            className="absolute inset-0 overflow-hidden"
            style={{
              opacity: on ? 1 : 0,
              transition: `opacity ${reduced ? MOTION.beatOutMs : MOTION.dissolveMs}ms ${MOTION.ease.inOut}`,
            }}
          >
            <Image
              src={mediaUrl(scene.storagePath)}
              alt=""
              fill
              sizes="300px"
              quality={75}
              priority={i === 0}
              className="object-cover"
              style={{
                objectPosition: position,
                transformOrigin: position,
                transform: on && !reduced ? "scale(1.08)" : "scale(1)",
                // Drift while on; snap back only once it has faded out.
                transition:
                  on && !reduced
                    ? `transform ${DRIFT_MS}ms linear`
                    : `transform 0ms linear ${MOTION.dissolveMs}ms`,
              }}
            />
            <div className="absolute inset-0 bg-linear-to-t from-scrim/85 via-scrim/40 to-scrim/20" />
            <p
              className={`${font.family} absolute right-6 bottom-[72px] left-6 line-clamp-6 type-essay text-ink text-shadow-beat`}
              style={{
                opacity: on ? 1 : 0,
                transform: on ? "none" : `translateY(${MOTION.beatRisePx}px)`,
                transition: `opacity ${MOTION.beatInMs}ms ease-out, transform ${MOTION.beatInMs}ms ease-out`,
                transitionDelay: on
                  ? `${MOTION.dissolveMs * MOTION.firstBeatAt}ms`
                  : "0ms",
              }}
            >
              {scene.line}
            </p>
          </div>
        );
      })}

      {scenes.length > 1 && (
        <div aria-hidden className="absolute top-5 right-4 left-4 flex gap-1">
          {scenes.map((scene, i) => (
            <span
              key={`${scene.storagePath}-bar-${i}`}
              className={`h-[3px] flex-1 rounded-full transition-colors duration-500 ${i <= at ? "bg-ink" : "bg-ink/30"}`}
            />
          ))}
        </div>
      )}

      {story?.scored && scenes.length > 0 && (
        <p
          aria-hidden
          className="absolute bottom-7 left-6 flex items-center gap-2 type-label-small text-ink-soft"
        >
          <span className="text-accent">
            <MusicIcon />
          </span>
          SCORED · SONG FROM YOUR MUSIC APP
        </p>
      )}
    </div>
  );
}
