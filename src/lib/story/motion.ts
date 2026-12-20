import { plainText } from "./inline";
// The typer reads MOTION only when it runs, so this cycle is safe.
import { typerSchedule } from "./typer";
import type { BreatherLength, Pace, Scene } from "./types";

/**
 * Motion tokens (DESIGN-SYSTEM.md → Motion).
 * Starting values, tuned by eye on real photos. Only opacity and transform
 * ever animate.
 */
export const MOTION = {
  dissolveMs: 1400,
  beatOutMs: 350,
  beatInMs: 500,
  beatRisePx: 8,
  /** The new scene's first beat starts this far into the dissolve. */
  firstBeatAt: 0.6,
  slideDriftScale: 1.08,
  /** The drift is never faster than its full scale over this long. */
  slideDriftMinMs: 20_000,
  scrollDriftScale: 1.05,
  /** Scroll: the essay fades in over the photo as reading begins. */
  essayInMs: 900,
  /** Scroll: a scene change dissolves across this share of the viewport height. */
  scrollTransitionZone: 0.35,
  /**
   * Scroll: during a dissolve the outgoing photo eases up by this share of
   * the viewport height while the incoming one rises the same distance into
   * place. 0 turns the parallax off.
   */
  scrollParallax: 0.15,
  /**
   * The embed's moving cover (`MovingCover`), at rest in another site's
   * page. Its own motion, apart from the story's drift.
   */
  cover: {
    /** The photo breathes: in, then back out, endlessly (no jump). */
    breatheMs: 14_000,
    breatheFrom: 1.03,
    breatheTo: 1.13,
    /** Scanlines over the photo: a dark line every this many pixels. */
    scanlineGapPx: 3,
    scanlineOpacity: 0.06,
    /** A faint lighter band rolls down the photo, once per this long. */
    rollMs: 7_000,
    rollOpacity: 0.1,
    /** Edges and corners darken by up to this much, under the overlays. */
    vignette: 0.45,
  },
  typer: {
    charsPerSecond: 30,
    commaPauseMs: 250,
    sentencePauseMs: 600,
    /** On top of the sentence pause after an ellipsis ("..." or "…"). */
    ellipsisExtraMs: 150,
    /** Extra at a line break (or blank line), on top of any punctuation pause. */
    lineBreakPauseMs: 150,
  },
  /**
   * Slide auto-play: how long a beat holds once it is fully on screen before
   * the next one. Typing already paces the reading, so a typed line holds
   * briefly (a little longer for longer lines); a heading holds like a title
   * card; a beat revisited by going back (shown whole) gets reading time.
   */
  autoPlay: {
    typedHoldMs: 1600,
    typedPerWordMs: 30,
    typedMaxMs: 3200,
    headingHoldMs: 3000,
    revisitWpm: 250,
    revisitMaxMs: 8000,
    /** A line that fades in whole (Beat pace) is read from scratch once
     * it's in: reading time at this pace (as a revisit's, and about
     * Typer's overall), then the typed hold. */
    fadedWpm: 250,
    fadedMaxMs: 30_000,
    /** A breather's hold, counted once its photo has dissolved in. */
    breatherMs: { short: 2500, medium: 4500, long: 8000 },
  },
  /**
   * Scroll auto-play: the essay drifts up on its own, never stopping, each
   * stretch at its own speed so it passes in its time (`scrollTimeline()`,
   * `useScrollAutoPlay`). A paragraph's top crosses the reading line, then
   * its bottom does, in its reading time; the open stretch before a new
   * scene (phones) or a heading (desktop) passes in `gapMs`, so the photo's
   * dissolve has room.
   */
  scrollAutoPlay: {
    /** A paragraph's reading pace, as Beat pace's (`autoPlay.fadedWpm`). */
    wpm: 250,
    /** On top of a paragraph's reading time. */
    paragraphExtraMs: 1000,
    headingMs: 3000,
    /** A section's label and title, over its photo. */
    sectionMs: 3500,
    /** An inline song card: passed, not waited at. */
    songMs: 4000,
    /**
     * An open stretch (at least `gapMin` of the screen) between text:
     * crossed in one smooth glide, easing out of the last line and into
     * the next.
     */
    gapMs: 5000,
    gapMin: 0.2,
    /** From the "Scroll" hint to the first lines on the reading line. */
    openingMs: 2500,
    /** From the last lines to the end card in place. */
    endMs: 4000,
    /**
     * The reading line, as a share of the screen's height from the top:
     * inside the band where lines are fully shown (phone 55–84%, desktop
     * 22–80%), so the line being read is never fading.
     */
    linePhone: 0.7,
    lineDesktop: 0.5,
    /**
     * Where a story's first lines sit as it opens (share of the screen's
     * height from the top): low, just inside the fully shown band, so the
     * photo has the screen while the reader settles in; they rise to the
     * reading line at the first paragraph's pace.
     */
    startPhone: 0.82,
    startDesktop: 0.72,
    /** How long a change of speed takes to settle. */
    easeMs: 1200,
    /**
     * Starting from still (the story opening, play, carrying on after a
     * re-read): the drift eases in over this long, slow, then reading pace.
     */
    startMs: 2500,
  },
  /** With reduced motion on, drift stops and dissolves shorten to this. */
  reducedDissolveMs: 400,
  ease: {
    inOut: "cubic-bezier(0.45, 0, 0.55, 1)",
    in: "cubic-bezier(0.32, 0, 0.67, 0)",
    out: "cubic-bezier(0.33, 1, 0.68, 1)",
    linear: "linear",
  },
} as const;

export interface TransitionTiming {
  /** The incoming photo's dissolve over the outgoing one. */
  inMs: number;
  /** When the new scene's first beat should start, from the beginning. */
  firstBeatMs: number;
}

/**
 * Timing for a scene change: always a dissolve (nothing hard-cuts, and no
 * scene drops to black), shorter with reduced motion.
 */
export function transitionTiming(reducedMotion = false): TransitionTiming {
  const inMs = reducedMotion ? MOTION.reducedDissolveMs : MOTION.dissolveMs;
  return { inMs, firstBeatMs: inMs * MOTION.firstBeatAt };
}

const wordCount = (text: string) =>
  plainText(text).trim().split(/\s+/).filter(Boolean).length;

/** What is on screen when an auto-play hold starts. */
export type HoldKind = "typed" | "faded" | "heading" | "revisit";

/** Slide auto-play: how long a fully shown beat holds before the next. */
export function beatHoldMs(text: string, kind: HoldKind): number {
  const a = MOTION.autoPlay;
  const words = wordCount(text);
  if (kind === "heading") return a.headingHoldMs;
  if (kind === "faded") {
    return Math.min(
      a.fadedMaxMs,
      (words / a.fadedWpm) * 60_000 + a.typedHoldMs
    );
  }
  if (kind === "revisit") {
    return Math.min(
      a.revisitMaxMs,
      (words / a.revisitWpm) * 60_000 + a.typedHoldMs
    );
  }
  // A typed beat that trails off ("..." or "…" at its end) lingers a
  // little, as an ellipsis does mid-beat.
  const trailing = endsInEllipsis(plainText(text))
    ? MOTION.typer.ellipsisExtraMs
    : 0;
  return (
    Math.min(a.typedMaxMs, a.typedHoldMs + words * a.typedPerWordMs) + trailing
  );
}

/** Ends in an ellipsis, a closing quote or bracket after it allowed. */
const endsInEllipsis = (text: string) => /(\.\.\.|…)["'”’)\]]?\s*$/.test(text);

/** Slide auto-play: how long a breather holds once its photo is in. */
export function breatherMs(length: BreatherLength = "medium"): number {
  return MOTION.autoPlay.breatherMs[length];
}

/**
 * How long a reader will likely spend on a beat, so a Slide scene's drift can
 * span the whole scene: typing plus the auto-play hold, or for fade pace the
 * line arriving plus its reading-time hold (as auto-play holds it).
 */
export function estimateBeatMs(
  marked: string,
  pace: Pace,
  heading = false
): number {
  // Typed and read as words: markers take no time.
  const text = plainText(marked);
  // A heading arrives whole at either pace and holds like a title card.
  if (heading) return MOTION.beatInMs + beatHoldMs(text, "heading");
  if (pace === "typer") {
    // Typing, as the typer times it (its own schedule: the same pauses;
    // done when the last character shows), then the hold.
    const schedule = typerSchedule(text);
    const typing = schedule.length ? schedule[schedule.length - 1] : 0;
    return typing + beatHoldMs(text, "typed");
  }
  // As the reader holds it under auto-play: in, then its reading time.
  return MOTION.beatInMs + beatHoldMs(text, "faded");
}

/**
 * Estimated time on a Slide scene at `pace` (see `scenePace()`): all its
 * beats, or a breather's hold, at least 4 seconds.
 */
export function estimateSceneMs(scene: Scene, pace: Pace): number {
  if (!scene.beats.length) {
    return Math.max(4000, breatherMs(scene.settings.breather));
  }
  const beats = scene.beats.reduce(
    (ms, beat) =>
      ms + estimateBeatMs(beat.text, pace, beat.settings.style === "heading"),
    0
  );
  return Math.max(4000, beats);
}

/**
 * How long a Slide photo takes to drift to `slideDriftScale`: across the
 * whole scene's read, but never faster than `slideDriftMinMs`, so short
 * one-line scenes still drift slowly.
 */
export function slideDriftMs(scene: Scene, pace: Pace): number {
  return Math.max(MOTION.slideDriftMinMs, estimateSceneMs(scene, pace));
}
