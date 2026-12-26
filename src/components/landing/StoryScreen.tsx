"use client";

import Image from "next/image";
import { InlineText } from "@/components/story/InlineText";
import {
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { Scrim } from "@/components/scene/Scrim";
import { ColorBars } from "@/components/ui/ColorBars";
import { MusicIcon } from "@/components/ui/icons";
import { BEAT_FONTS } from "@/lib/story/beat-fonts";
import type {
  FeaturedScene,
  FeaturedSong,
  FeaturedStory,
} from "@/lib/story/featured";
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
import { Wordmark } from "./Wordmark";

/** Typing starts this far into a scene's dissolve, as in the reader. */
const TYPE_AT_MS = MOTION.dissolveMs * MOTION.firstBeatAt;
/**
 * Every scene is on for the same time, whatever its words: scene one's
 * cadence (its line typed in and held), from one scene's dissolve to the
 * next. A Slide scene's beats share it evenly (`beatSlotMs`).
 */
const SCENE_MS = 6300;
/**
 * With an `ending`: how long it has after each scene, before the static,
 * the words clearing and the card fading in included.
 */
const ENDING_MS = 3000;
/**
 * Changing channel between scenes: a flash of TV static (`STATIC_MS`),
 * then the colour bars (`BARS_MS`). The next scene cuts in beneath.
 * (Reduced motion: no tuning in, and a soft fade between scenes.)
 */
const STATIC_MS = 150;
/** Long enough to show every time (one frame alone can be dropped), short
 * enough to read as a flash: about three frames at 60Hz. */
const BARS_MS = 50;
/**
 * Tuning in, as each loop opens (and when the screen first appears): a few
 * beats of TV static (`TUNE_STATIC_MS`), then the same quick flash of
 * colour bars, then the first scene, which keeps its full time (its clock
 * starts after this, `TUNE_MS`).
 */
const TUNE_STATIC_MS = 1200;
const TUNE_MS = TUNE_STATIC_MS + BARS_MS;
/**
 * Scroll: the paragraphs start with only their first line on screen, above
 * the reader's bottom margin (4rem), and rise at a gentle pace (screen px a
 * second) through the scene and on as it fades out. It's for the feel of
 * it, not for reading it all.
 */
const scrollFrom = (screenH: number) => screenH - 64 - 36;
const SCROLL_PX_PER_S = 55;
/** That pace is for a phone's height; other screens rise in proportion. */
const PHONE_H = 844;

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
 * A story playing as readers meet it (DESIGN-SYSTEM.md → Landing), for the
 * landing page's phone and the sign-in page's TV: laid out at `screen`'s
 * size in CSS px, in the reader's phone or desktop layout (`layout`: text
 * position, scrim, beat
 * type), and scaled down: by `scale`, or to fill its positioned parent's
 * width. It mixes both StoryModes and
 * both Slide paces, scene by scene (`play`): typer scenes type their lines
 * one after another (the reader's typer pace and holds), fade scenes fade
 * each line in, each clearing before the next; Scroll scenes' lines rise
 * as paragraphs over the photo, starting from their first line at the
 * bottom left. Every scene is on for the same time (`SCENE_MS`); between
 * them a flash of TV static then colour bars, the next cutting in beneath;
 * each loop opens on a few beats of static first (tuning in). Each photo drifts slowly at its focal point.
 * With `chrome`, progress bars along the top and the song note when it's
 * scored. Waits while the tab is hidden. Reduced motion: no drift, typing
 * or rising, steady holds. With no story, a dark screen with the colour
 * bars and wordmark. `onScene` hears which scene is on. With an `ending`,
 * every scene closes on it, over its darkened photo, before the static.
 */
export function StoryScreen({
  story,
  screen,
  scale,
  layout = "phone",
  chrome = false,
  ending,
  onScene,
}: {
  story: FeaturedStory | null;
  screen: { w: number; h: number };
  /** Omitted: fit the parent's width. */
  scale?: number;
  /** The reader's phone or desktop layout (text place, scrim, type). */
  layout?: "phone" | "desktop";
  chrome?: boolean;
  /** Shown after each scene (its words clear first): a story's end card. */
  ending?: ReactNode;
  onScene?: (at: number) => void;
}) {
  const fillRef = useRef<HTMLDivElement | null>(null);
  const [fitted, setFitted] = useState<number | null>(null);
  useLayoutEffect(() => {
    const el = fillRef.current;
    if (scale !== undefined || !el) return;
    const observer = new ResizeObserver(() =>
      setFitted(el.clientWidth / screen.w)
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [scale, screen.w]);
  const shownScale = scale ?? fitted;

  const reduced = useReducedMotion();
  const scenes = story?.scenes ?? [];
  const count = scenes.length;
  /** Where the loop is: each scene, then again. Ever rising, so each
   * showing of a scene is new (its typing restarts). */
  const [step, setStep] = useState(0);
  /** The scene showing (-1 with none). */
  const at = count ? step % count : -1;
  const [beat, setBeat] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const hasEnding = !!ending;
  /** The scene is over and its ending is showing. */
  const [ended, setEnded] = useState(false);
  /** The channel change showing: tuning in (a few beats of static, then
   * the bars) as a loop opens; a flash of static, then bars, between
   * scenes. */
  const [channel, setChannel] = useState<
    "tune" | "tune-bars" | "static" | "bars" | null
  >(() => (count ? "tune" : null));
  /** What shows: nothing of it with reduced motion (a soft fade instead). */
  const shown = reduced ? null : channel;
  /** The loop's opening scene waits for tuning in. */
  const tuning = at === 0 && !reduced;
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

  useEffect(() => onScene?.(at), [at, onScene]);

  // Tuning in: the static's few beats, then the bars and mark. Between
  // scenes: the static flashes, then the colour bars, then the scene.
  useEffect(() => {
    if (channel === "tune") {
      const t = setTimeout(() => setChannel("tune-bars"), TUNE_STATIC_MS);
      return () => clearTimeout(t);
    }
    if (channel === "tune-bars") {
      const t = setTimeout(() => setChannel(null), BARS_MS);
      return () => clearTimeout(t);
    }
    if (channel === "static") {
      const t = setTimeout(() => setChannel("bars"), STATIC_MS);
      return () => clearTimeout(t);
    }
    if (channel === "bars") {
      const t = setTimeout(() => setChannel(null), BARS_MS);
      return () => clearTimeout(t);
    }
  }, [channel]);

  // Every scene for the same time, then its ending (when there is one), then
  // the next: at once if the tab is showing, else when it's shown again (both
  // cancelled on cleanup, so a re-run or leaving the page never leaves a
  // second clock going).
  useEffect(() => {
    if (!count) return;
    const advance = () => {
      if (hasEnding && !ended) {
        setEnded(true);
        return;
      }
      setEnded(false);
      setStep((i) => i + 1);
      setBeat(0);
      setLeaving(false);
      // Back to the first scene: tune in again; otherwise a quick cut.
      if (!reduced) setChannel((step + 1) % count === 0 ? "tune" : "static");
    };
    const onShown = () => {
      if (document.visibilityState !== "visible") return;
      document.removeEventListener("visibilitychange", onShown);
      advance();
    };
    const t = setTimeout(
      () => {
        if (document.visibilityState === "visible") advance();
        else document.addEventListener("visibilitychange", onShown);
      },
      ended ? ENDING_MS : SCENE_MS + (tuning ? TUNE_MS : 0)
    );
    return () => {
      clearTimeout(t);
      document.removeEventListener("visibilitychange", onShown);
    };
  }, [step, count, reduced, tuning, hasEnding, ended]);

  // Slide: start the beat.
  useEffect(() => {
    if (!isSlide || reduced) return;
    const t = setTimeout(
      () => setStartedKey(beatKey),
      beat === 0 ? TYPE_AT_MS + (tuning ? TUNE_MS : 0) : 0
    );
    return () => clearTimeout(t);
  }, [isSlide, reduced, beat, beatKey, tuning]);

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
    // `beat`: each beat sets its own timer (with reduced motion `started`
    // stays true, so nothing else would change between beats).
  }, [isSlide, started, lastBeat, scene, beat]);

  // Scroll: the rise runs as an animation, not a style, so it carries on
  // while the scene fades out after the next one starts.
  useEffect(() => {
    const el = riseRef.current;
    if (!scene || isSlide || !el) return;
    const ms = SCENE_MS + (hasEnding ? ENDING_MS : 0) + MOTION.dissolveMs * 2;
    const from = scrollFrom(screen.h);
    const to = from - (ms * SCROLL_PX_PER_S * (screen.h / PHONE_H)) / 1000;
    el.getAnimations().forEach((a) => a.cancel());
    el.animate(
      [
        { transform: `translateY(${from}px)` },
        { transform: `translateY(${reduced ? from : to}px)` },
      ],
      // From the scene change, under the static: already moving when the
      // scene appears.
      {
        duration: ms,
        delay: tuning ? TUNE_MS : 0,
        easing: "linear",
        fill: "both",
      }
    );
  }, [step, scene, isSlide, reduced, screen.h, tuning, hasEnding]);

  /** The on scene's drift lasts its whole time on screen. */
  const driftMs = SCENE_MS + (hasEnding ? ENDING_MS : 0) + MOTION.dissolveMs;

  const font = BEAT_FONTS[story?.beatFont ?? "newsreader"];

  return (
    <div ref={fillRef} className="absolute inset-0 overflow-hidden">
      {/* The screen at full size, in the reader's phone or desktop layout
          (`data-screen` turns the `desktop:` styles off or on). */}
      <div
        data-screen={layout}
        className={`${font.variable} absolute top-0 left-0 origin-top-left overflow-hidden`}
        style={{
          width: screen.w,
          height: screen.h,
          transform: `scale(${shownScale ?? 0})`,
          visibility: shownScale === null ? "hidden" : undefined,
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
                sizes={`${screen.w}px`}
                quality={75}
                priority={i === 0}
                className="object-cover"
                style={{
                  objectPosition: focus,
                  transformOrigin: focus,
                  transform: on && !reduced ? "scale(1.08)" : "scale(1)",
                  // Drift while on (the loop's opening scene waits for the
                  // static to tune in); snap back only once it has faded out.
                  transition:
                    on && !reduced
                      ? `transform ${driftMs}ms linear ${tuning ? TUNE_MS : 0}ms`
                      : `transform 0ms linear ${MOTION.dissolveMs}ms`,
                }}
              />
              <Scrim strength={s.scrim} position={s.position} screen={layout} />

              {s.play !== "scroll" ? (
                <div
                  className={textFrameClasses(s.position)}
                  // Clear of the song bar, when there is one.
                  style={
                    chrome && story?.song ? { top: SONG_BAR_ROOM } : undefined
                  }
                >
                  <p
                    className={`${textBlockClasses(s.position)} ${font.className} ${font.wideClassName} whitespace-pre-line text-ink text-shadow-beat`}
                    style={(() => {
                      // Fade: each beat rises in once started; any beat
                      // fades out before the next.
                      const waiting = on && s.play === "fade" && !started;
                      return {
                        opacity: on && (leaving || waiting || ended) ? 0 : 1,
                        transform: waiting
                          ? `translateY(${MOTION.beatRisePx}px)`
                          : "none",
                        transition:
                          leaving || ended
                            ? `opacity ${MOTION.beatOutMs}ms ${MOTION.ease.in}`
                            : waiting
                              ? "none"
                              : `opacity ${MOTION.beatInMs}ms ${MOTION.ease.out}, transform ${MOTION.beatInMs}ms ${MOTION.ease.out}`,
                      };
                    })()}
                  >
                    {/* Typing: the rest invisible, so the line doesn't
                        reflow. Fading out: the beat it ended on. */}
                    <InlineText
                      text={on ? line : s.lines[s.lines.length - 1]}
                      // Typed scenes only: letter by letter, kept while they fade
                      // out, so their spacing never changes. Fade scenes
                      // and reduced motion: the plain line.
                      revealed={
                        s.play === "typer" && !reduced
                          ? on
                            ? revealed
                            : Infinity
                          : undefined
                      }
                      italic={font.italic}
                      bold={font.bold}
                    />
                  </p>
                </div>
              ) : (
                <div
                  ref={on ? riseRef : undefined}
                  className="absolute inset-x-0 top-0"
                  style={{
                    transform: `translateY(${scrollFrom(screen.h)}px)`,
                    // The words clear for the ending.
                    opacity: on && ended ? 0 : 1,
                    transition:
                      on && ended
                        ? `opacity ${MOTION.beatOutMs}ms ${MOTION.ease.in}`
                        : "none",
                    // Clear of the song bar, when there is one.
                    marginTop: chrome && story?.song ? SONG_BAR_ROOM : 0,
                  }}
                >
                  <div className={scrollColumnClasses(s.position)}>
                    <div
                      className={`${scrollBlockClasses(s.position)} text-shadow-beat`}
                    >
                      {s.lines.map((text, j) => (
                        <p
                          key={j}
                          className={`mb-6 whitespace-pre-line ${font.className} ${font.wideClassName} text-ink`}
                        >
                          <InlineText
                            text={text}
                            italic={font.italic}
                            bold={font.bold}
                          />
                        </p>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {/* The ending: the photo darkens as the words clear, then the card
            comes in. Gone at once, under the static. */}
        {ending && count > 0 && (
          <div aria-hidden>
            <div
              className="absolute inset-0 bg-scrim"
              style={{
                opacity: ended ? 0.6 : 0,
                transition: ended
                  ? `opacity ${MOTION.beatInMs}ms ${MOTION.ease.out}`
                  : "none",
              }}
            />
            <div
              className="absolute inset-0 flex items-center justify-center"
              style={{
                opacity: ended ? 1 : 0,
                transition: ended
                  ? `opacity ${MOTION.beatInMs}ms ${MOTION.ease.out} ${MOTION.beatOutMs}ms`
                  : "none",
              }}
            >
              {ending}
            </div>
          </div>
        )}

        {chrome && count > 1 && (
          <div aria-hidden className="absolute top-5 right-4 left-4 flex gap-1">
            {scenes.map((s, i) => (
              <span
                key={`${s.storagePath}-bar-${i}`}
                className={`h-[3px] flex-1 rounded-full transition-colors duration-500 ${i <= at ? "bg-ink" : "bg-ink/30"}`}
              />
            ))}
          </div>
        )}

        {chrome && story?.song && count > 0 && (
          <SongBar song={story.song} below={count > 1} />
        )}
        {/* Over everything, as a channel change would be. */}
        <TvStatic on={shown === "tune" || shown === "static"} />
        {(shown === "tune-bars" || shown === "bars") && (
          <ColorBars className="absolute inset-0 h-full!" />
        )}
      </div>
    </div>
  );
}

/** How far a scene's words move down to clear the song bar. */
const SONG_BAR_ROOM = 28;

/**
 * The phone's song bar, as Instagram shows a story's music: under the
 * progress bars, the song's cover art, its title and artist sliding along
 * in a line (a marquee, faded at the edges), and an equalizer bouncing, so
 * the story looks like it's playing with its song. Still with reduced
 * motion (the line truncated).
 */

function SongBar({ song, below }: { song: FeaturedSong; below: boolean }) {
  const line = `${song.title} · ${song.artist}`;
  return (
    <div
      aria-hidden
      className={`absolute right-4 left-4 flex items-center gap-2.5 text-shadow-beat ${below ? "top-9" : "top-5"}`}
    >
      {song.artworkPath ? (
        <Image
          src={mediaUrl(song.artworkPath)}
          alt=""
          width={32}
          height={32}
          sizes="32px"
          className="size-8 shrink-0 rounded-sm shadow-float"
        />
      ) : (
        <span className="flex size-8 shrink-0 items-center justify-center rounded-sm bg-scrim/60 text-ink [&_svg]:size-4">
          <MusicIcon />
        </span>
      )}
      <div className="flex min-w-0 flex-1 items-center gap-1.5 type-ui-small text-ink">
        <span className="shrink-0 [&_svg]:size-3.5">
          <MusicIcon />
        </span>
        <div className="song-marquee min-w-0 flex-1 overflow-hidden">
          <div className="song-marquee-track flex w-max">
            <span className="pr-8 whitespace-nowrap">{line}</span>
            <span className="pr-8 whitespace-nowrap">{line}</span>
          </div>
        </div>
      </div>
      <span className="flex h-3.5 shrink-0 items-end gap-[2px]">
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className="song-eq h-full w-[3px] rounded-full bg-ink"
            style={{ animationDelay: `${-i * 0.27}s` }}
          />
        ))}
      </span>
    </div>
  );
}
