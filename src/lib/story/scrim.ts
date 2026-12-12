import type { Media, Placement, Scene } from "./types";

/**
 * Scrims keep story text readable over any photo (PRD → Text over images,
 * DESIGN-SYSTEM.md → Text over photos).
 *
 * Two layers of black: a base dim over the whole photo, and a gradient that
 * is darkest behind the text. Strengths are opacities, 0–1, so a scrim can
 * blend smoothly from one scene's strength to the next during a dissolve and
 * never drops to zero.
 */

/**
 * The gradient's shape, from where the text sits: an edge, the center, or
 * (desktop) a corner.
 */
export type ScrimPlacement =
  | "bottom"
  | "top"
  | "center"
  | "left"
  | "right"
  | "top-left"
  | "top-right"
  | "bottom-left"
  | "bottom-right";

/**
 * The phone gradient for a cell: the text band spans the width, so only
 * up/down shapes it.
 */
export function phoneScrimShape(cell: Placement): ScrimPlacement {
  return cell.v;
}

/** The desktop gradient for a cell: an edge, a corner or the center. */
export function desktopScrimShape(cell: Placement): ScrimPlacement {
  if (cell.v === "center") return cell.h;
  if (cell.h === "center") return cell.v;
  return `${cell.v}-${cell.h}`;
}

export interface ScrimStrength {
  /** Opacity of the whole-photo dim. */
  base: number;
  /** Opacity of the gradient at its darkest point, behind the text. */
  text: number;
}

/** `scrim-base` and `scrim-text` from the design tokens. */
export const DEFAULT_SCRIM: ScrimStrength = { base: 0.3, text: 0.78 };

/** Even over a dark photo, text gets some gradient behind it for definition. */
const MIN_TEXT = 0.45;
/** Never black out the photo completely. */
const MAX_TEXT = 0.92;

/** WCAG body-text contrast floor. */
const CONTRAST_FLOOR = 4.5;
/** Relative luminance of `ink` (#f4f1ea). */
const INK_LUMINANCE = 0.8808;
/** The brightest the text area may be and still meet the floor with `ink`. */
const MAX_BACKGROUND_LUMINANCE = (INK_LUMINANCE + 0.05) / CONTRAST_FLOOR - 0.05;

const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, n));

/**
 * The lightest text gradient that still gives `ink` text 4.5:1 over a photo
 * whose text area has this relative luminance (0 black, 1 white).
 *
 * Black at opacity `a` over luminance `L` leaves `L × (1 − a)`; the base dim
 * and the gradient stack, so the text area ends at `L × (1 − base) × (1 − text)`.
 */
export function minTextScrim(luminance: number, base = DEFAULT_SCRIM.base) {
  const through = luminance * (1 - base);
  if (through <= MAX_BACKGROUND_LUMINANCE) return 0;
  return 1 - MAX_BACKGROUND_LUMINANCE / through;
}

/** The whole-photo dim follows the text gradient, up to this. */
const MAX_BASE = 0.45;

/** The base dim that goes with a text gradient strength (0.30 at 0.78). */
function baseFor(text: number): number {
  return Math.min(MAX_BASE, (DEFAULT_SCRIM.base * text) / DEFAULT_SCRIM.text);
}

/**
 * The automatic darkness behind the text for a photo, 0–1: what a scene gets
 * when the writer hasn't moved the slider. With the photo's brightness
 * measured (at import, build step 9) it's just enough for the contrast
 * floor; until then it's the design-system default.
 */
export function autoScrim(media: Media): number {
  if (media.luminance === undefined) return DEFAULT_SCRIM.text;
  const needed = Math.max(
    MIN_TEXT,
    minTextScrim(media.luminance, DEFAULT_SCRIM.base)
  );
  // Never below the floor `minScrim` works out with the moving base dim, so
  // the slider's default always matches what the reader draws.
  return Math.max(clamp(needed, MIN_TEXT, MAX_TEXT), minScrim(media));
}

/**
 * The lightest a writer may make it: the contrast floor once the photo's
 * brightness is measured, else no limit (0).
 */
export function minScrim(media: Media): number {
  const L = media.luminance;
  if (L === undefined) return 0;
  // The base dim moves with the gradient, so search for the floor.
  for (let t = 0; t <= 1; t += 0.01) {
    if (L * (1 - baseFor(t)) * (1 - t) <= MAX_BACKGROUND_LUMINANCE) {
      return Math.round(t * 100) / 100;
    }
  }
  return 1;
}

/**
 * The scrim for a scene: the writer's darkness if they set one (never below
 * the contrast floor), else the automatic one. 0 means no darkening at all.
 */
export function sceneScrim(
  media: Media,
  scene: Pick<Scene, "settings">
): ScrimStrength {
  const text = clamp(
    scene.settings.scrim ?? autoScrim(media),
    minScrim(media),
    1
  );
  return { base: baseFor(text), text };
}

/** The `scrim` colour token at a percentage. */
const black = (percent: number) =>
  `color-mix(in srgb, var(--color-scrim) ${percent}%, transparent)`;

/**
 * The gradient's shape for each placement, at full strength. The layer's
 * opacity sets how dark it actually is.
 */
export const SCRIM_GRADIENT: Record<ScrimPlacement, string> = {
  bottom: `linear-gradient(to top, ${black(100)} 0%, ${black(92)} 22%, ${black(55)} 45%, transparent 75%)`,
  top: `linear-gradient(to bottom, ${black(100)} 0%, ${black(92)} 22%, ${black(55)} 45%, transparent 75%)`,
  left: `linear-gradient(to right, ${black(100)} 0%, ${black(92)} 25%, ${black(55)} 45%, transparent 70%)`,
  right: `linear-gradient(to left, ${black(100)} 0%, ${black(92)} 25%, ${black(55)} 45%, transparent 70%)`,
  center: `radial-gradient(ellipse 75% 60% at 50% 50%, ${black(100)} 0%, ${black(80)} 40%, transparent 100%)`,
  // Corners (desktop): a soft fade out from the corner the column sits in.
  "top-left": `radial-gradient(ellipse 90% 95% at 0% 0%, ${black(100)} 0%, ${black(88)} 30%, ${black(50)} 55%, transparent 80%)`,
  "top-right": `radial-gradient(ellipse 90% 95% at 100% 0%, ${black(100)} 0%, ${black(88)} 30%, ${black(50)} 55%, transparent 80%)`,
  "bottom-left": `radial-gradient(ellipse 90% 95% at 0% 100%, ${black(100)} 0%, ${black(88)} 30%, ${black(50)} 55%, transparent 80%)`,
  "bottom-right": `radial-gradient(ellipse 90% 95% at 100% 100%, ${black(100)} 0%, ${black(88)} 30%, ${black(50)} 55%, transparent 80%)`,
};
