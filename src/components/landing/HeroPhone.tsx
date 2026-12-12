"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
import { typerSchedule } from "@/lib/story/typer";
import { Wordmark } from "./Wordmark";

/** Typing starts this far into a scene's dissolve, as in the reader. */
const TYPE_AT_MS = MOTION.dissolveMs * MOTION.firstBeatAt;
/** The screen is laid out at a real phone's size (iPhone, in CSS px), as
 * readers see it, then scaled down to fit beside the hero. */
const SCREEN = { w: 390, h: 844 };
const SCALE = 0.62;
/** Reduced motion: no typing or rising; each beat or scene holds this long. */
const STILL_HOLD_MS = 4200;
/** Scroll: the paragraphs rise at a gentle reading pace (screen px a
 * second), starting with their top this far down the screen… */
const SCROLL_PX_PER_S = 55;
const SCROLL_FROM = 0.72;
/**
 * …but Scroll is for the feel of it, not for reading it all: the next scene
 * dissolves in before the text's end comes up from below the screen (its
 * bottom still this far under the edge), the text rising on as it fades.
 * At least this long; a short block starts lower to rise that long (but
 * shows two lines at first), and none longer than this.
 */
const SCROLL_END_BELOW = 40;
const SCROLL_MIN_MS = 3000;
const SCROLL_MAX_MS = 7000;
const SCROLL_FIRST_LINES_PX = 72;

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

/** How long a Slide scene is on screen, roughly: its beats typed and held. */
function slideSceneMs(scene: FeaturedScene): number {
  return scene.lines.reduce((ms, line) => {
    const schedule = typerSchedule(line);
    const shown =
      scene.play === "typer"
        ? schedule.length
          ? schedule[schedule.length - 1]
          : 0
        : MOTION.beatInMs;
    return ms + shown + holdMs(scene, line) + MOTION.beatOutMs;
  }, TYPE_AT_MS);
}

/** How long a Slide beat holds once shown: as the reader's auto-play would
 * after typing; faded in, long enough to read it. */
function holdMs(scene: FeaturedScene, line: string): number {
  return beatHoldMs(line, scene.play === "typer" ? "typed" : "revisit");
}

/** Scroll: where the paragraphs start, how fast they rise and when the
 * next scene takes over (`shownMs`, from the start of the rise). */
function scrollPath(height: number) {
  const speed = SCROLL_PX_PER_S / 1000;
  const endsBelow = SCREEN.h + SCROLL_END_BELOW;
  const from = Math.min(
    SCREEN.h - SCROLL_FIRST_LINES_PX,
    Math.max(SCREEN.h * SCROLL_FROM, endsBelow + SCROLL_MIN_MS * speed - height)
  );
  const untilEnd = (from + height - endsBelow) / speed;
  const shownMs = Math.min(SCROLL_MAX_MS, Math.max(SCROLL_MIN_MS, untilEnd));
  // The rise runs on past `shownMs`, through the fade-out.
  const ms = shownMs + MOTION.dissolveMs * 2;
  return { from, to: from - ms * speed, ms, shownMs };
}

/**
 * The landing page's phone (DESIGN-SYSTEM.md → Landing): a story
 * (PHONE_STORY, else the example) playing as readers meet it, on a real
 * 390 × 844 phone screen scaled down, laid out as the reader lays it out on
 * a phone (text position, scrim, beat type). It mixes both StoryModes and
 * both Slide paces, scene by scene (`play`): typer scenes type their lines
 * one after another (the reader's typer pace and holds), fade scenes fade
 * each line in, each clearing before the next; Scroll scenes' lines rise
 * as paragraphs over the photo from the bottom left. Each photo dissolves in and drifts slowly at its focal point.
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

  // Scroll: the paragraphs' height, measured, sets how far they rise.
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const riseRef = useRef<HTMLDivElement | null>(null);
  const [rise, setRise] = useState<{ at: number; height: number } | null>(null);
  const rising = !isSlide && rise?.at === at ? rise : null;
  const path = useMemo(
    () => (rising ? scrollPath(rising.height) : null),
    [rising]
  );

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
    };
    go();
  }, [count]);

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
  // held, it clears and the next types; after the last, the next scene.
  const beatShown = reduced || (isTyper ? typing && typer.done : started);
  const lastBeat = isSlide && beat >= scene.lines.length - 1;
  useEffect(() => {
    if (!isSlide || !beatShown) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    timers.push(
      setTimeout(
        () => {
          if (lastBeat) {
            nextScene();
            return;
          }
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
  }, [isSlide, isTyper, beatShown, lastBeat, reduced, scene, line, nextScene]);

  // Scroll: measure the paragraphs, let them rise, then the next scene.
  useEffect(() => {
    if (isSlide || !count) return;
    let frame = requestAnimationFrame(() => {
      // A second frame, so the start position is painted before rising.
      frame = requestAnimationFrame(() =>
        setRise({ at, height: scrollRef.current?.offsetHeight ?? 0 })
      );
    });
    return () => cancelAnimationFrame(frame);
  }, [isSlide, count, at]);
  useEffect(() => {
    if (!path) return;
    const t = setTimeout(
      () => nextScene(),
      reduced ? STILL_HOLD_MS : TYPE_AT_MS + path.shownMs
    );
    return () => clearTimeout(t);
  }, [path, reduced, nextScene]);

  // Scroll: the rise runs as an animation, not a style, so it carries on
  // while the scene fades out after the next one starts.
  useEffect(() => {
    const el = riseRef.current;
    if (!path || !el) return;
    el.getAnimations().forEach((a) => a.cancel());
    el.animate(
      [
        { transform: `translateY(${path.from}px)` },
        { transform: `translateY(${path.to}px)` },
      ],
      reduced
        ? { duration: 0, fill: "forwards" }
        : {
            duration: path.ms,
            delay: TYPE_AT_MS,
            easing: "linear",
            // Hold the start through the delay, the end after.
            fill: "both",
          }
    );
  }, [path, reduced]);

  /** The on scene's drift lasts its whole time on screen. */
  const driftMs = useMemo(() => {
    if (!scene) return 0;
    const onFor =
      scene.play !== "scroll"
        ? slideSceneMs(scene)
        : TYPE_AT_MS + (path?.shownMs ?? SCROLL_MAX_MS);
    return onFor + MOTION.dissolveMs;
  }, [scene, path]);

  const font = BEAT_FONTS[story?.beatFont ?? "plex-sans"];

  return (
    <div
      role="img"
      aria-label={
        story
          ? `${story.title}, playing on a phone: photos dissolve into each other while lines of the story type out or scroll up over them`
          : "An Antenna story on a phone"
      }
      className="relative shrink-0 overflow-hidden rounded-[24px] bg-bg-sunken shadow-float ring-6 ring-surface outline outline-1 outline-control"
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
                transition: `opacity ${reduced ? MOTION.beatOutMs : MOTION.dissolveMs}ms ${MOTION.ease.inOut}`,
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
              <Scrim strength={s.scrim} position={s.position} screen="phone" />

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
                    transform: `translateY(${SCREEN.h * SCROLL_FROM}px)`,
                  }}
                >
                  <div className={scrollColumnClasses(s.position)}>
                    <div
                      ref={on ? scrollRef : undefined}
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
          <div aria-hidden className="absolute top-5 right-4 left-4 flex gap-1">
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
      </div>
    </div>
  );
}
