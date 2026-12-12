"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { ColorBars } from "@/components/ui/ColorBars";
import { MusicIcon } from "@/components/ui/icons";
import { BEAT_FONTS } from "@/lib/story/beat-fonts";
import type { FeaturedStory } from "@/lib/story/featured";
import { focalPosition } from "@/lib/story/focal";
import { mediaUrl } from "@/lib/story/media";
import { useTyper } from "@/hooks/useTyper";
import { beatHoldMs, MOTION } from "@/lib/story/motion";
import { typerSchedule } from "@/lib/story/typer";
import { Wordmark } from "./Wordmark";

/** Typing starts this far into a scene's dissolve, as in the reader. */
const TYPE_AT_MS = MOTION.dissolveMs * MOTION.firstBeatAt;
/** Reduced motion: no typing; each scene holds this long. */
const STILL_HOLD_MS = 4200;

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
 * story (PHONE_STORY, else the example) playing as readers meet it in
 * typer mode: each scene's photo dissolves in, drifting slowly at its
 * focal point, and its first line types out over the darkening in the
 * story's font (the reader's typer pace), holds as long as the reader's
 * auto-play would, then the next scene dissolves in. Progress bars along
 * the top; the song note when it's scored. Waits while the tab is hidden.
 * Reduced motion: no drift, no typing, a steady hold. With no Live story,
 * a dark screen with the colour bars and wordmark.
 */
export function HeroPhone({ story }: { story: FeaturedStory | null }) {
  const reduced = useReducedMotion();
  const [at, setAt] = useState(0);
  const scenes = story?.scenes ?? [];

  const line = scenes[at]?.line ?? "";
  // Typing starts once the photo is most of the way in; keyed by scene.
  const [typingAt, setTypingAt] = useState(-1);
  const typing = typingAt === at && !reduced;
  const typer = useTyper(line, `${at}`, typing);
  const revealed = reduced ? line.length : typing ? typer.revealed : 0;
  const typedFor = useMemo(() => {
    const schedule = typerSchedule(line);
    return schedule.length ? schedule[schedule.length - 1] : 0;
  }, [line]);

  useEffect(() => {
    if (reduced || !scenes.length) return;
    const t = setTimeout(() => setTypingAt(at), TYPE_AT_MS);
    return () => clearTimeout(t);
  }, [at, reduced, scenes.length]);

  // Next scene: after the line is typed and has held, or a steady hold
  // with reduced motion. Waits while the tab is hidden.
  const finished = reduced || (typing && typer.done);
  useEffect(() => {
    if (scenes.length < 2 || !finished) return;
    let t: ReturnType<typeof setTimeout>;
    const advance = () => {
      if (document.visibilityState === "visible") {
        setAt((i) => (i + 1) % scenes.length);
      } else {
        t = setTimeout(advance, 1000);
      }
    };
    t = setTimeout(
      advance,
      reduced ? STILL_HOLD_MS : beatHoldMs(line, "typed")
    );
    return () => clearTimeout(t);
  }, [finished, reduced, line, scenes.length]);

  /** The on scene's drift lasts its whole time on screen. */
  const driftMs =
    TYPE_AT_MS + typedFor + beatHoldMs(line, "typed") + MOTION.dissolveMs;

  const font = BEAT_FONTS[story?.beatFont ?? "plex-sans"];

  return (
    <div
      role="img"
      aria-label={
        story
          ? `${story.title}, playing on a phone: photos dissolve into each other while lines of the story appear over them`
          : "An Antenna story on a phone"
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
                    ? `transform ${driftMs}ms linear`
                    : `transform 0ms linear ${MOTION.dissolveMs}ms`,
              }}
            />
            <div className="absolute inset-0 bg-linear-to-t from-scrim/85 via-scrim/40 to-scrim/20" />
            <p
              className={`${font.family} absolute right-6 bottom-[72px] left-6 line-clamp-6 type-essay text-ink text-shadow-beat`}
            >
              {on ? (
                <>
                  {scene.line.slice(0, revealed)}
                  {/* The rest, invisible, so the line doesn't reflow. */}
                  <span className="invisible">
                    {scene.line.slice(revealed)}
                  </span>
                </>
              ) : (
                scene.line
              )}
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
