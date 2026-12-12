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
import { MOTION } from "@/lib/story/motion";
import { TvStatic } from "./TvStatic";
import { Wordmark, WordmarkStacked } from "./Wordmark";

/** Typing starts this far into a scene's dissolve, as in the reader. */
const TYPE_AT_MS = MOTION.dissolveMs * MOTION.firstBeatAt;
/** The screen is laid out at a real phone's size (iPhone, in CSS px), as
 * readers see it, then scaled down to fit beside the hero. */
const SCREEN = { w: 390, h: 844 };
const SCALE = 0.62;
/**
 * Every scene is on for the same time, whatever its words: scene one's
 * cadence (its line typed in and held), from one scene's dissolve to the
 * next. A Slide scene's beats share it evenly (`beatSlotMs`).
 */
const SCENE_MS = 6300;
/**
 * Changing channel: out of the plain page, TV static held a beat longer
 * (`BRAND_MS`) with the stacked Antenna lockup over it, the answer to the
 * page; back to the page, a quarter second of static; between scenes, a
 * flash of colour bars (`BARS_MS`). The next cuts in beneath. (Reduced
 * motion: a soft fade instead.)
 */
const STATIC_MS = 250;
const BRAND_MS = 1200;
/** Scene one starts later by what the lockup adds, and keeps its time. */
const BRAND_EXTRA_MS = BRAND_MS - STATIC_MS;
/** Long enough to show every time (one frame alone can be dropped), short
 * enough to read as a flash: about three frames at 60Hz. */
const BARS_MS = 50;
/**
 * Each loop opens on the story as a plain page: warm paper, dark ink, its
 * title and every line, a blinking cursor. It holds this long, then the
 * channel changes to the first scene: before and after.
 */
const PAGE_MS = 2500;
/** The cursor's blink, on then off. */
const BLINK_MS = 1060;
/** The glow behind the phone, scene by scene: colour-bar hues, cycling. */
const GLOWS = [
  "bg-bar-magenta",
  "bg-bar-blue",
  "bg-bar-yellow",
  "bg-bar-green",
  "bg-bar-red",
];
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

/**
 * A Slide scene's time, shared evenly by its beats: from the first beat's
 * start to the next scene, less the fade between beats. Each beat types
 * or fades in, holds, and clears at the end of its share.
 */
function beatSlotMs(scene: FeaturedScene): number {
  const beats = Math.max(1, scene.lines.length);
  return (SCENE_MS - TYPE_AT_MS - (beats - 1) * MOTION.beatOutMs) / beats;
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
 * them a flash of colour bars, into and out of the plain page a quarter
 * second of TV static, the next cutting in beneath. Each photo drifts slowly at its focal point.
 * Progress bars along the top; the song note when it's scored. Waits while
 * the tab is hidden. Reduced motion: no drift, typing or rising, steady
 * holds. Each loop opens on the story as a plain page (warm paper, dark
 * ink, every line, a blinking cyan cursor, as in the logo) for
 * `PAGE_MS`, then the channel changes to scene one: before and after.
 * With no story, a dark screen with the colour bars and wordmark.
 */
export function HeroPhone({ story }: { story: FeaturedStory | null }) {
  const reduced = useReducedMotion();
  const scenes = story?.scenes ?? [];
  const count = scenes.length;
  /** Where the loop is: the plain page, then each scene, then again. Ever
   * rising, so each showing of a scene is new (its typing restarts). */
  const [step, setStep] = useState(0);
  const onPage = count > 0 && step % (count + 1) === 0;
  /** The scene showing, or -1 on the page. */
  const at = onPage || !count ? -1 : (step % (count + 1)) - 1;
  const [beat, setBeat] = useState(0);
  const [leaving, setLeaving] = useState(false);
  /** The channel change showing: static with the lockup (leaving the
   * page), static (back to it), or colour bars (between scenes). */
  const [channel, setChannel] = useState<"brand" | "static" | "bars" | null>(
    null
  );
  const scene: FeaturedScene | undefined = scenes[at];
  const isSlide = !!scene && scene.play !== "scroll";
  const isTyper = scene?.play === "typer";

  // Slide: the current beat starts (types, or fades in) once the photo is
  // most of the way in (the first beat) or the last one has cleared.
  const beatKey = `${step}:${beat}`;
  const line = isSlide ? (scene.lines[beat] ?? "") : "";
  const [startedKey, setStartedKey] = useState("");
  const started = reduced || startedKey === beatKey;
  const typing = isTyper && !reduced && started;
  const typer = useTyper(line, beatKey, typing);
  const revealed =
    !isTyper || reduced ? line.length : typing ? typer.revealed : 0;

  const riseRef = useRef<HTMLDivElement | null>(null);
  const cursorRef = useRef<HTMLSpanElement | null>(null);

  /** Leaving the page, or the last scene for it. */
  const toOrFromPage = onPage || at === count - 1;

  /** On to the next scene (or the page), once the tab is showing. */
  const nextScene = useCallback(() => {
    if (!count) return;
    const go = () => {
      if (document.visibilityState !== "visible") {
        setTimeout(go, 1000);
        return;
      }
      setStep((i) => i + 1);
      setBeat(0);
      setLeaving(false);
      // Static with the lockup out of the page, static back to it, colour
      // bars between scenes.
      if (!reduced) {
        setChannel(onPage ? "brand" : toOrFromPage ? "static" : "bars");
      }
    };
    go();
  }, [count, reduced, onPage, toOrFromPage]);

  // The static clears after a quarter second; the colour bars after a
  // flash.
  useEffect(() => {
    if (channel === "static" || channel === "brand") {
      const t = setTimeout(
        () => setChannel(null),
        channel === "brand" ? BRAND_MS : STATIC_MS
      );
      return () => clearTimeout(t);
    }
    if (channel === "bars") {
      const t = setTimeout(() => setChannel(null), BARS_MS);
      return () => clearTimeout(t);
    }
  }, [channel]);

  // The page, then every scene for the same time, then the next.
  useEffect(() => {
    if (!count) return;
    const t = setTimeout(
      nextScene,
      onPage ? PAGE_MS : SCENE_MS + (at === 0 && !reduced ? BRAND_EXTRA_MS : 0)
    );
    return () => clearTimeout(t);
  }, [step, count, onPage, at, reduced, nextScene]);

  // The page's cursor blinks (on, then off) while it shows.
  useEffect(() => {
    const el = cursorRef.current;
    if (!onPage || !el || reduced) return;
    const blink = el.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: BLINK_MS,
      iterations: Infinity,
      easing: "steps(2, jump-none)",
    });
    return () => blink.cancel();
  }, [onPage, reduced]);

  // Slide: start the beat.
  useEffect(() => {
    if (!isSlide || reduced) return;
    const t = setTimeout(
      () => setStartedKey(beatKey),
      beat === 0 ? TYPE_AT_MS + (at === 0 ? BRAND_EXTRA_MS : 0) : 0
    );
    return () => clearTimeout(t);
  }, [isSlide, reduced, beat, beatKey, at]);

  // Slide: each beat has an even share of the scene; at the end of it, it
  // clears and the next starts. The last holds until the scene changes.
  const lastBeat = !!scene && isSlide && beat >= scene.lines.length - 1;
  useEffect(() => {
    if (!scene || !isSlide || !started || lastBeat) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    timers.push(
      setTimeout(() => {
        setLeaving(true);
        timers.push(
          setTimeout(() => {
            setBeat((b) => b + 1);
            setLeaving(false);
          }, MOTION.beatOutMs)
        );
      }, beatSlotMs(scene))
    );
    return () => timers.forEach(clearTimeout);
  }, [isSlide, started, lastBeat, scene]);

  // Scroll: the rise runs as an animation, not a style, so it carries on
  // while the scene fades out after the next one starts.
  useEffect(() => {
    const el = riseRef.current;
    if (!scene || isSlide || !el) return;
    const ms = SCENE_MS + MOTION.dissolveMs * 2;
    const to = SCROLL_FROM - (ms * SCROLL_PX_PER_S) / 1000;
    el.getAnimations().forEach((a) => a.cancel());
    el.animate(
      [
        { transform: `translateY(${SCROLL_FROM}px)` },
        { transform: `translateY(${reduced ? SCROLL_FROM : to}px)` },
      ],
      // From the scene change, under the static: already moving when the
      // scene appears.
      {
        duration: ms,
        delay: at === 0 && !reduced ? BRAND_EXTRA_MS : 0,
        easing: "linear",
        fill: "both",
      }
    );
  }, [step, scene, isSlide, reduced, at]);

  /** The on scene's drift lasts its whole time on screen. */
  const driftMs = SCENE_MS + MOTION.dissolveMs;

  const font = BEAT_FONTS[story?.beatFont ?? "plex-sans"];

  return (
    // A faint glow behind a graphite bezel, so the phone stands off the dark
    // page; its colour changes with each scene.
    <div className="relative shrink-0">
      <div
        aria-hidden
        className={`absolute -inset-12 rounded-full opacity-20 blur-3xl transition-colors duration-1000 ${onPage ? "bg-ink" : GLOWS[Math.max(0, at) % GLOWS.length]}`}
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

          {/* The plain page: the story as a document, before it plays. */}
          {story && count > 0 && (
            <div
              aria-hidden
              className="absolute inset-0 overflow-hidden bg-ink px-7 pt-20 text-on-ink"
              style={{
                opacity: onPage ? 1 : 0,
                // A cut under the static; reduced motion, a soft fade.
                transition: reduced
                  ? `opacity ${MOTION.beatOutMs}ms ${MOTION.ease.inOut}`
                  : "none",
              }}
            >
              <p className="type-display-title">{story.title}</p>
              <p className="mt-1 mb-6 type-ui-small opacity-60">
                by {story.byline}
              </p>
              {scenes
                .flatMap((s) => s.lines)
                .map((text, i) => (
                  <p
                    key={i}
                    className={`mb-4 whitespace-pre-line ${font.family} text-[17px] leading-[26px]`}
                  >
                    {text}
                    {i === 0 && (
                      <span
                        ref={cursorRef}
                        className="ml-0.5 inline-block h-[1em] w-[0.45em] bg-accent align-[-0.15em]"
                      />
                    )}
                  </p>
                ))}
            </div>
          )}

          {count > 1 && !onPage && (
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

          {story?.scored && count > 0 && !onPage && (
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
          <TvStatic on={channel === "static" || channel === "brand"} />
          {channel === "brand" && (
            <div className="absolute inset-0 flex items-center justify-center">
              {/* A soft dark halo, so the lockup reads over the noise. */}
              <div className="absolute size-[340px] rounded-full bg-scrim/70 blur-2xl" />
              <WordmarkStacked className="relative type-display-cover-wide text-ink" />
            </div>
          )}
          {channel === "bars" && (
            <ColorBars className="absolute inset-0 h-full!" />
          )}
        </div>
      </div>
    </div>
  );
}
