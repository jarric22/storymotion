"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { Scrim } from "@/components/scene/Scrim";
import { ColorBars } from "@/components/ui/ColorBars";
import { MusicIcon } from "@/components/ui/icons";
import { BEAT_FONTS } from "@/lib/story/beat-fonts";
import type { FeaturedScene, FeaturedStory } from "@/lib/story/featured";
import { focalPosition } from "@/lib/story/focal";
import { mediaUrl } from "@/lib/story/media";
import {
  scrollBlockClasses,
  scrollColumnClasses,
  textBlockClasses,
  textFrameClasses,
} from "@/lib/story/text-layout";
import { useTyper } from "@/hooks/useTyper";
import { beatHoldMs, MOTION } from "@/lib/story/motion";
import { TvStatic } from "./TvStatic";
import { Wordmark } from "./Wordmark";

/** Typing starts this far into a scene's dissolve, as in the reader. */
const TYPE_AT_MS = MOTION.dissolveMs * MOTION.firstBeatAt;
/** The screen is laid out at a real phone's size (iPhone, in CSS px), as
 * readers see it, then scaled down to fit beside the hero. */
const SCREEN = { w: 390, h: 844 };
const SCALE = 0.62;
/**
 * Every scene is on for the same time, whatever its words: scene one's
 * cadence (its line typed in and held), from one scene's dissolve to the
 * next. Slide beats beyond what fits are cut off by the next scene.
 */
const SCENE_MS = 6300;
/** Between scenes, a quarter second of TV static, then a flash of colour
 * bars (one painted frame), like changing channel; the next scene cuts in
 * beneath. (Reduced motion: a soft fade instead.) */
const STATIC_MS = 250;
/** Reduced motion: no typing; each Slide beat holds this long. */
const STILL_HOLD_MS = 4200;
/**
 * Scroll: the paragraphs start with only their first line on screen, above
 * the reader's bottom margin (4rem), and rise at a gentle pace (screen px a
 * second) through the scene and on as it fades out. It's for the feel of
 * it, not for reading it all.
 */
const SCROLL_FROM = SCREEN.h - 64 - 36;
const SCROLL_PX_PER_S = 55;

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

/** How long a Slide beat holds once shown: as the reader's auto-play would
 * after typing; faded in, long enough to read it. */
function holdMs(scene: FeaturedScene, line: string): number {
  return beatHoldMs(line, scene.play === "typer" ? "typed" : "revisit");
}

/**
 * The landing page's phone (DESIGN-SYSTEM.md → Landing): a story
 * (PHONE_STORY, else the example) playing as readers meet it, on a real
 * 390 × 844 phone screen scaled down, laid out as the reader lays it out on
 * a phone (text position, scrim, beat type). It mixes both StoryModes and
 * both Slide paces, scene by scene (`play`): typer scenes type their lines
 * one after another (the reader's typer pace and holds), fade scenes fade
 * each line in, each clearing before the next; Scroll scenes' lines rise
 * as paragraphs over the photo, starting from their first line at the
 * bottom left. Every scene is on for the same time (`SCENE_MS`); between
 * them, a quarter second of TV static and a flash of colour bars, the next
 * cutting in beneath. Each photo drifts slowly at its focal point.
 * Progress bars along the top; the song note when it's scored. Waits while
 * the tab is hidden. Reduced motion: no drift, typing or rising, steady
 * holds. With no story, a dark screen with the colour bars and wordmark.
 */
export function HeroPhone({ story }: { story: FeaturedStory | null }) {
  const reduced = useReducedMotion();
  const scenes = story?.scenes ?? [];
  const count = scenes.length;
  const [at, setAt] = useState(0);
  const [beat, setBeat] = useState(0);
  const [leaving, setLeaving] = useState(false);
  /** The channel change between scenes: static, then colour bars. */
  const [channel, setChannel] = useState<"static" | "bars" | null>(null);
  const scene = scenes[at];
  const isSlide = !!scene && scene.play !== "scroll";
  const isTyper = scene?.play === "typer";

  // Slide: the current beat starts (types, or fades in) once the photo is
  // most of the way in (the first beat) or the last one has cleared.
  const beatKey = `${at}:${beat}`;
  const line = isSlide ? (scene.lines[beat] ?? "") : "";
  const [startedKey, setStartedKey] = useState("");
  const started = reduced || startedKey === beatKey;
  const typing = isTyper && !reduced && started;
  const typer = useTyper(line, beatKey, typing);
  const revealed =
    !isTyper || reduced ? line.length : typing ? typer.revealed : 0;

  const riseRef = useRef<HTMLDivElement | null>(null);

  /** On to the next scene, once the tab is showing. */
  const nextScene = useCallback(() => {
    if (count < 2) return;
    const go = () => {
      if (document.visibilityState !== "visible") {
        setTimeout(go, 1000);
        return;
      }
      setAt((i) => (i + 1) % count);
      setBeat(0);
      setLeaving(false);
      if (!reduced) setChannel("static");
    };
    go();
  }, [count, reduced]);

  // The static gives way to the colour bars, which show for one painted
  // frame (the shortest a screen can show), then the scene.
  useEffect(() => {
    if (channel === "static") {
      const t = setTimeout(() => setChannel("bars"), STATIC_MS);
      return () => clearTimeout(t);
    }
    if (channel === "bars") {
      // Effects run after the bars are painted; clear them before the next.
      const frame = requestAnimationFrame(() => setChannel(null));
      return () => cancelAnimationFrame(frame);
    }
  }, [channel]);

  // Every scene: the same time on screen, then the next.
  useEffect(() => {
    if (count < 2) return;
    const t = setTimeout(nextScene, SCENE_MS);
    return () => clearTimeout(t);
  }, [at, count, nextScene]);

  // Slide: start the beat.
  useEffect(() => {
    if (!isSlide || reduced) return;
    const t = setTimeout(
      () => setStartedKey(beatKey),
      beat === 0 ? TYPE_AT_MS : 0
    );
    return () => clearTimeout(t);
  }, [isSlide, reduced, beat, beatKey]);

  // Slide: once a beat is typed (or shown, with reduced motion) and has
  // held, it clears and the next starts; the last holds until the scene
  // changes.
  const beatShown = reduced || (isTyper ? typing && typer.done : started);
  const lastBeat = isSlide && beat >= scene.lines.length - 1;
  useEffect(() => {
    if (!isSlide || !beatShown || lastBeat) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    timers.push(
      setTimeout(
        () => {
          setLeaving(true);
          timers.push(
            setTimeout(() => {
              setBeat((b) => b + 1);
              setLeaving(false);
            }, MOTION.beatOutMs)
          );
        },
        reduced
          ? STILL_HOLD_MS
          : holdMs(scene, line) + (isTyper ? 0 : MOTION.beatInMs)
      )
    );
    return () => timers.forEach(clearTimeout);
  }, [isSlide, isTyper, beatShown, lastBeat, reduced, scene, line]);

  // Scroll: the rise runs as an animation, not a style, so it carries on
  // while the scene fades out after the next one starts.
  useEffect(() => {
    const el = riseRef.current;
    if (isSlide || !el) return;
    const ms = SCENE_MS + MOTION.dissolveMs * 2;
    const to = SCROLL_FROM - (ms * SCROLL_PX_PER_S) / 1000;
    el.getAnimations().forEach((a) => a.cancel());
    el.animate(
      [
        { transform: `translateY(${SCROLL_FROM}px)` },
        { transform: `translateY(${reduced ? SCROLL_FROM : to}px)` },
      ],
      // Hold the start through the delay, the end after.
      { duration: ms, delay: TYPE_AT_MS, easing: "linear", fill: "both" }
    );
  }, [at, isSlide, reduced]);

  /** The on scene's drift lasts its whole time on screen. */
  const driftMs = SCENE_MS + MOTION.dissolveMs;

  const font = BEAT_FONTS[story?.beatFont ?? "plex-sans"];

  return (
    // A faint glow in the colour-bar hues behind a graphite bezel, so the
    // phone stands off the dark page.
    <div className="relative shrink-0">
      <div
        aria-hidden
        className="absolute -inset-12 rounded-full bg-linear-to-br from-bar-cyan via-bar-magenta to-bar-blue opacity-20 blur-3xl"
      />
      <div
        role="img"
        aria-label={
          story
            ? `${story.title}, playing on a phone: photos dissolve into each other while lines of the story type out or scroll up over them`
            : "An Antenna story on a phone"
        }
        className="relative overflow-hidden rounded-[24px] bg-bg-sunken shadow-stage ring-6 ring-control outline-1 outline-offset-6 outline-border-strong"
        style={{ width: SCREEN.w * SCALE, height: SCREEN.h * SCALE }}
      >
        {/* A phone's screen at full size: the reader's phone layout (the
          `desktop:` styles stay off inside data-screen="phone"). */}
        <div
          data-screen="phone"
          className={`${font.variable} absolute top-0 left-0 origin-top-left overflow-hidden`}
          style={{
            width: SCREEN.w,
            height: SCREEN.h,
            transform: `scale(${SCALE})`,
          }}
        >
          {!count && (
            <div className="absolute inset-0 flex flex-col">
              <ColorBars />
              <div className="flex flex-1 items-center justify-center text-ink">
                <Wordmark />
              </div>
            </div>
          )}

          {scenes.map((s, i) => {
            const on = i === at;
            const focus = focalPosition({ x: s.focalX, y: s.focalY });
            return (
              <div
                key={`${s.storagePath}-${i}`}
                aria-hidden
                className="absolute inset-0 overflow-hidden"
                style={{
                  opacity: on ? 1 : 0,
                  // A cut under the static; reduced motion, a soft fade.
                  transition: reduced
                    ? `opacity ${MOTION.beatOutMs}ms ${MOTION.ease.inOut}`
                    : "none",
                }}
              >
                <Image
                  src={mediaUrl(s.storagePath)}
                  alt=""
                  fill
                  sizes="390px"
                  quality={75}
                  priority={i === 0}
                  className="object-cover"
                  style={{
                    objectPosition: focus,
                    transformOrigin: focus,
                    transform: on && !reduced ? "scale(1.08)" : "scale(1)",
                    // Drift while on; snap back only once it has faded out.
                    transition:
                      on && !reduced
                        ? `transform ${driftMs}ms linear`
                        : `transform 0ms linear ${MOTION.dissolveMs}ms`,
                  }}
                />
                <Scrim
                  strength={s.scrim}
                  position={s.position}
                  screen="phone"
                />

                {s.play !== "scroll" ? (
                  <div className={textFrameClasses(s.position)}>
                    <p
                      className={`${textBlockClasses(s.position)} ${font.className} whitespace-pre-line text-ink text-shadow-beat`}
                      style={(() => {
                        // Fade: each beat rises in once started; any beat
                        // fades out before the next.
                        const waiting = on && s.play === "fade" && !started;
                        return {
                          opacity: on && (leaving || waiting) ? 0 : 1,
                          transform: waiting
                            ? `translateY(${MOTION.beatRisePx}px)`
                            : "none",
                          transition: leaving
                            ? `opacity ${MOTION.beatOutMs}ms ${MOTION.ease.in}`
                            : waiting
                              ? "none"
                              : `opacity ${MOTION.beatInMs}ms ${MOTION.ease.out}, transform ${MOTION.beatInMs}ms ${MOTION.ease.out}`,
                        };
                      })()}
                    >
                      {on ? (
                        <>
                          {line.slice(0, revealed)}
                          {/* The rest, invisible, so the line doesn't reflow. */}
                          <span className="invisible">
                            {line.slice(revealed)}
                          </span>
                        </>
                      ) : (
                        // Fading out: the beat it ended on.
                        s.lines[s.lines.length - 1]
                      )}
                    </p>
                  </div>
                ) : (
                  <div
                    ref={on ? riseRef : undefined}
                    className="absolute inset-x-0 top-0"
                    style={{
                      transform: `translateY(${SCROLL_FROM}px)`,
                    }}
                  >
                    <div className={scrollColumnClasses(s.position)}>
                      <div
                        className={`${scrollBlockClasses(s.position)} text-shadow-beat`}
                      >
                        {s.lines.map((text, j) => (
                          <p
                            key={j}
                            className={`mb-6 whitespace-pre-line ${font.className} text-ink`}
                          >
                            {text}
                          </p>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {count > 1 && (
            <div
              aria-hidden
              className="absolute top-5 right-4 left-4 flex gap-1"
            >
              {scenes.map((s, i) => (
                <span
                  key={`${s.storagePath}-bar-${i}`}
                  className={`h-[3px] flex-1 rounded-full transition-colors duration-500 ${i <= at ? "bg-ink" : "bg-ink/30"}`}
                />
              ))}
            </div>
          )}

          {story?.scored && count > 0 && (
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
          {/* Over everything, as a channel change would be. */}
          <TvStatic on={channel === "static"} />
          {channel === "bars" && (
            <ColorBars className="absolute inset-0 h-full!" />
          )}
        </div>
      </div>
    </div>
  );
}
