import type { Media, Scene } from "./types";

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
 * The gradient's shape, from where the text sits: bottom, center or top on a
 * phone; left, center or right column on desktop.
 */
export type ScrimPlacement =
  "bottom" | "lower" | "top" | "center" | "left" | "right";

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

/**
 * The scrim for a scene. With the photo's brightness measured (at import,
 * build step 9) it adapts so text meets the contrast floor; until then it
 * uses the design-system defaults. The author's `scrimAdjust` only ever adds
 * darkness.
 */
export function sceneScrim(media: Media, scene: Scene): ScrimStrength {
  const adjust = clamp(scene.settings.scrimAdjust ?? 0, 0, 1);
  const base = DEFAULT_SCRIM.base;
  const floor =
    media.luminance === undefined
      ? DEFAULT_SCRIM.text
      : Math.max(MIN_TEXT, minTextScrim(media.luminance, base));
  return { base, text: clamp(floor + adjust, floor, MAX_TEXT) };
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
  // Lower half only: for photos that sit at the top (half and fit scenes),
  // so the darkening never reaches the photo.
  lower: `linear-gradient(to top, ${black(100)} 0%, ${black(85)} 25%, transparent 55%)`,
  top: `linear-gradient(to bottom, ${black(100)} 0%, ${black(92)} 22%, ${black(55)} 45%, transparent 75%)`,
  left: `linear-gradient(to right, ${black(100)} 0%, ${black(92)} 25%, ${black(55)} 45%, transparent 70%)`,
  right: `linear-gradient(to left, ${black(100)} 0%, ${black(92)} 25%, ${black(55)} 45%, transparent 70%)`,
  center: `radial-gradient(ellipse 75% 60% at 50% 50%, ${black(100)} 0%, ${black(80)} 40%, transparent 100%)`,
};
