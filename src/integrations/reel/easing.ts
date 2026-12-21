import { MOTION } from "@/lib/story/motion";

/**
 * The readers' easings (`MOTION.ease`, CSS cubic-béziers) as functions of
 * progress, so a frame at any moment shows what the browser would.
 */
export type Ease = (x: number) => number;

/** A CSS `cubic-bezier(x1, y1, x2, y2)`: y for a progress x in 0–1. */
function cubicBezier(x1: number, y1: number, x2: number, y2: number): Ease {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sampleX = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sampleY = (t: number) => ((ay * t + by) * t + cy) * t;
  const slopeX = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    // Newton's method, then bisection if it stalls.
    let t = x;
    for (let i = 0; i < 8; i++) {
      const err = sampleX(t) - x;
      if (Math.abs(err) < 1e-6) return sampleY(t);
      const d = slopeX(t);
      if (Math.abs(d) < 1e-6) break;
      t -= err / d;
    }
    let lo = 0;
    let hi = 1;
    t = x;
    for (let i = 0; i < 30; i++) {
      const v = sampleX(t);
      if (Math.abs(v - x) < 1e-6) break;
      if (v < x) lo = t;
      else hi = t;
      t = (lo + hi) / 2;
    }
    return sampleY(t);
  };
}

function parse(css: string): Ease {
  if (css === "linear") return (x) => Math.min(1, Math.max(0, x));
  const m = css.match(/cubic-bezier\(([^)]+)\)/);
  if (!m) return (x) => Math.min(1, Math.max(0, x));
  const [x1, y1, x2, y2] = m[1].split(",").map(Number);
  return cubicBezier(x1, y1, x2, y2);
}

export const EASE = {
  inOut: parse(MOTION.ease.inOut),
  in: parse(MOTION.ease.in),
  out: parse(MOTION.ease.out),
  linear: parse(MOTION.ease.linear),
};

/** Progress through a change that started at `from` and lasts `ms`,
 * eased (0 before it, 1 once done). */
export function progress(
  t: number,
  from: number,
  ms: number,
  ease: Ease = EASE.inOut
): number {
  if (t <= from) return 0;
  if (ms <= 0 || t >= from + ms) return 1;
  return ease((t - from) / ms);
}

export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
