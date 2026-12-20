import { MOTION } from "./motion";

/** What a stretch of the essay holds, for its reading time. */
export type MarkKind = "paragraph" | "heading" | "section" | "song";

/**
 * Something in the essay, in scroll positions: `at` is where the page is
 * when its top meets the reading line, `height` how far it then has to
 * travel for its bottom to meet it.
 */
export interface Mark {
  at: number;
  height: number;
  kind: MarkKind;
  /** A paragraph's words (plain, markers left out). */
  words: number;
}

/** A scene with no text (a breather): its hold, where its stretch starts. */
export interface Breather {
  at: number;
  ms: number;
}

/**
 * The page moves from `from` to `to` (scroll positions) in `ms`. A
 * `glide` is an open stretch (the opening, a scene's break, the run to the
 * end card): crossed in one eased move (`glideAt()`), not at a steady
 * speed.
 */
export interface Segment {
  from: number;
  to: number;
  ms: number;
  glide: boolean;
}

const A = MOTION.scrollAutoPlay;

/** How long a mark takes to pass the reading line. */
export function markMs(kind: MarkKind, words: number): number {
  if (kind === "heading") return A.headingMs;
  if (kind === "section") return A.sectionMs;
  if (kind === "song") return A.songMs;
  return (words / A.wpm) * 60_000 + A.paragraphExtraMs;
}

/**
 * Scroll auto-play's timeline: the essay from the top (`0`) to the end
 * card in place (`end`), as stretches the page passes at a steady speed
 * each. A mark's own stretch takes its reading time; an open stretch after
 * it (at least `gapMin` of the screen `vh`) takes `gapMs`, plus any
 * breathers it passes. A stretch too short to move through gives its time
 * to the next.
 */
export function scrollTimeline({
  marks,
  breathers,
  end,
  vh,
}: {
  marks: Mark[];
  breathers: Breather[];
  end: number;
  vh: number;
}): Segment[] {
  const segments: Segment[] = [];
  // A breather above the first reachable position (a photo-only first
  // scene) counts from the top.
  const held = (from: number, to: number) =>
    breathers.reduce((ms, b) => {
      const at = Math.max(0, b.at);
      return at >= from && at < to ? ms + b.ms : ms;
    }, 0);
  let carry = 0;
  const push = (from: number, to: number, ms: number, glide = false) => {
    const time = ms + held(from, to) + carry;
    if (to - from < 1) {
      carry = time;
      return;
    }
    carry = 0;
    segments.push({ from, to, ms: time, glide });
  };

  // Only what the page can bring to the reading line.
  const reachable = marks.filter((m) => m.at < end);
  if (!reachable.length) {
    if (end >= 1) segments.push({ from: 0, to: end, ms: A.endMs, glide: true });
    return segments;
  }
  const first = reachable[0];
  // The opening, with the hold of any breather it passes.
  if (first.at >= 1) push(0, first.at, A.openingMs, true);

  reachable.forEach((mark, k) => {
    const next = reachable[k + 1];
    const nextAt = next ? next.at : end;
    const readEnd = Math.min(nextAt, mark.at + mark.height);
    const read = markMs(mark.kind, mark.words);
    if (nextAt - readEnd >= A.gapMin * vh) {
      push(mark.at, readEnd, read);
      push(readEnd, nextAt, next ? A.gapMs : A.endMs, true);
    } else {
      push(mark.at, nextAt, read);
    }
  });
  // Time still carried at the very end has nowhere to go: the end card is in.
  return segments;
}

/** The segment at scroll position `p` (the last one past the end). */
export function segmentAt(segments: Segment[], p: number): Segment | null {
  for (const s of segments) if (p < s.to) return s;
  return segments[segments.length - 1] ?? null;
}

/** A segment's average speed, px/s. */
export const rate = (s: Segment) => ((s.to - s.from) / s.ms) * 1000;

/** A glide across an open stretch: from `p0` to `p1` in `T` seconds,
 * leaving at speed `v0` and arriving at `v1` (px/s). */
export interface Glide {
  p0: number;
  p1: number;
  v0: number;
  v1: number;
  T: number;
}

/**
 * Where a glide is, and how fast it's going, `t` seconds in: a cubic
 * Hermite curve, so it leaves at the speed the page had and arrives at the
 * next paragraph's, speeding up and slowing down smoothly in between (no
 * kick at either end, as a sudden change of speed would give).
 */
export function glideAt(g: Glide, t: number): { p: number; v: number } {
  const s = Math.min(1, Math.max(0, t / g.T));
  const s2 = s * s;
  const s3 = s2 * s;
  const p =
    (2 * s3 - 3 * s2 + 1) * g.p0 +
    (s3 - 2 * s2 + s) * g.T * g.v0 +
    (-2 * s3 + 3 * s2) * g.p1 +
    (s3 - s2) * g.T * g.v1;
  const v =
    ((6 * s2 - 6 * s) * g.p0 +
      (3 * s2 - 4 * s + 1) * g.T * g.v0 +
      (-6 * s2 + 6 * s) * g.p1 +
      (3 * s2 - 2 * s) * g.T * g.v1) /
    g.T;
  return { p: Math.min(g.p1, p), v };
}
