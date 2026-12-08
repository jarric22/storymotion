import type { Pace, Scene, SceneTransition } from "./types";
import { DEFAULT_TRANSITION } from "./types";

/**
 * Motion tokens (PRD → Motion tokens, DESIGN-SYSTEM.md → Motion).
 * Starting values, tuned by eye on real photos. Only opacity and transform
 * ever animate.
 */
export const MOTION = {
  dissolveMs: 1400,
  dip: { outMs: 600, holdMs: 400, inMs: 600 },
  beatOutMs: 350,
  beatInMs: 500,
  beatRisePx: 8,
  /** The new scene's first beat starts this far into the dissolve. */
  firstBeatAt: 0.6,
  slideDriftScale: 1.08,
  /** The drift is never faster than its full scale over this long. */
  slideDriftMinMs: 20_000,
  scrollDriftScale: 1.05,
  /** Scroll: a scene change dissolves across this share of the viewport height. */
  scrollTransitionZone: 0.35,
  /**
   * Scroll: during a dissolve the outgoing photo eases up by this share of
   * the viewport height while the incoming one rises the same distance into
   * place. 0 turns the parallax off.
   */
  scrollParallax: 0.15,
  typer: { charsPerSecond: 30, commaPauseMs: 250, sentencePauseMs: 600 },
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
  kind: SceneTransition;
  /** Fade out to black first (dip only); 0 for dissolves. */
  outMs: number;
  /** Black hold between out and in (dip only). */
  holdMs: number;
  /** The incoming photo's fade in. */
  inMs: number;
  /** Total length. */
  totalMs: number;
  /** When the new scene's first beat should start, from the beginning. */
  firstBeatMs: number;
}

/** Timings for a scene's transition, honouring reduced motion. */
export function transitionTiming(
  transition: SceneTransition = DEFAULT_TRANSITION,
  reducedMotion = false
): TransitionTiming {
  if (reducedMotion) {
    const inMs = MOTION.reducedDissolveMs;
    // A dip still reads as a chapter break: a short fade through black.
    const outMs = transition === "dip-to-black" ? inMs : 0;
    const total = outMs + inMs;
    return {
      kind: transition,
      outMs,
      holdMs: 0,
      inMs,
      totalMs: total,
      firstBeatMs: outMs + inMs * MOTION.firstBeatAt,
    };
  }
  if (transition === "dip-to-black") {
    const { outMs, holdMs, inMs } = MOTION.dip;
    return {
      kind: transition,
      outMs,
      holdMs,
      inMs,
      totalMs: outMs + holdMs + inMs,
      firstBeatMs: outMs + holdMs + inMs * MOTION.firstBeatAt,
    };
  }
  const inMs = MOTION.dissolveMs;
  return {
    kind: transition,
    outMs: 0,
    holdMs: 0,
    inMs,
    totalMs: inMs,
    firstBeatMs: inMs * MOTION.firstBeatAt,
  };
}

/** Comfortable reading speed for fade pace, in words per minute. */
const READ_WPM = 200;
/** Extra time a reader lingers on each beat before tapping on. */
const BEAT_LINGER_MS = 1500;

/**
 * How long a reader will likely spend on a beat, so a Slide scene's drift can
 * span the whole scene. An estimate only: the reader advances by tapping.
 */
export function estimateBeatMs(text: string, pace: Pace): number {
  if (pace === "typer") {
    const { charsPerSecond, commaPauseMs, sentencePauseMs } = MOTION.typer;
    const commas = (text.match(/[,;:]/g) ?? []).length;
    const stops = (text.match(/[.!?](\s|$)/g) ?? []).length;
    return (
      (text.length / charsPerSecond) * 1000 +
      commas * commaPauseMs +
      stops * sentencePauseMs +
      BEAT_LINGER_MS
    );
  }
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return (words / READ_WPM) * 60_000 + MOTION.beatInMs + BEAT_LINGER_MS;
}

/** Estimated time on a Slide scene: all its beats, at least 4 seconds. */
export function estimateSceneMs(scene: Scene, storyPace: Pace): number {
  const pace = scene.settings.pace ?? storyPace;
  const beats = scene.beats.reduce(
    (ms, beat) => ms + estimateBeatMs(beat.text, pace),
    0
  );
  return Math.max(4000, beats);
}

/**
 * How long a Slide photo takes to drift to `slideDriftScale`: across the
 * whole scene's read, but never faster than `slideDriftMinMs`, so short
 * one-line scenes still drift slowly.
 */
export function slideDriftMs(scene: Scene, storyPace: Pace): number {
  return Math.max(MOTION.slideDriftMinMs, estimateSceneMs(scene, storyPace));
}
