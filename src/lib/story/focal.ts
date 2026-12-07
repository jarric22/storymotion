import type { FocalPoint } from "./types";
import { DEFAULT_FOCAL } from "./types";

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

const pct = (n: number) => `${(clamp01(n) * 100).toFixed(1)}%`;

/**
 * CSS for a focal point. Used both as `object-position` (which part of the
 * photo survives the crop on a portrait phone or a landscape desktop) and as
 * `transform-origin` (the point the drift slowly zooms toward).
 */
export function focalPosition(focal: FocalPoint = DEFAULT_FOCAL): string {
  return `${pct(focal.x)} ${pct(focal.y)}`;
}
