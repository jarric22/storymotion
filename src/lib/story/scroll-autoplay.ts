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

/** The page moves from `from` to `to` (scroll positions) in `ms`. */
export interface Segment {
  from: number;
  to: number;
  ms: number;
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
  const held = (from: number, to: number) =>
    breathers.reduce(
      (ms, b) => (b.at >= from && b.at < to ? ms + b.ms : ms),
      0
    );
  let carry = 0;
  const push = (from: number, to: number, ms: number) => {
    const time = ms + held(from, to) + carry;
    if (to - from < 1) {
      carry = time;
      return;
    }
    carry = 0;
    segments.push({ from, to, ms: time });
  };

  // Only what the page can bring to the reading line.
  const reachable = marks.filter((m) => m.at < end);
  if (!reachable.length) {
    if (end >= 1) segments.push({ from: 0, to: end, ms: A.endMs });
    return segments;
  }
  const first = reachable[0];
  if (first.at >= 1) segments.push({ from: 0, to: first.at, ms: A.openingMs });

  reachable.forEach((mark, k) => {
    const next = reachable[k + 1];
    const nextAt = next ? next.at : end;
    const readEnd = Math.min(nextAt, mark.at + mark.height);
    const read = markMs(mark.kind, mark.words);
    if (nextAt - readEnd >= A.gapMin * vh) {
      push(mark.at, readEnd, read);
      push(readEnd, nextAt, next ? A.gapMs : A.endMs);
    } else {
      push(mark.at, nextAt, read);
    }
  });
  // Time still carried at the very end has nowhere to go: the end card is in.
  return segments;
}

/** The speed (px/s) the timeline asks for at scroll position `p`. */
export function speedAt(segments: Segment[], p: number): number {
  if (!segments.length) return 0;
  let seg = segments[segments.length - 1];
  for (const s of segments) {
    if (p < s.to) {
      seg = s;
      break;
    }
  }
  return ((seg.to - seg.from) / seg.ms) * 1000;
}
