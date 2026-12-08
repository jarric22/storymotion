import {
  SCRIM_GRADIENT,
  type ScrimPlacement,
  type ScrimStrength,
} from "@/lib/story/scrim";
import { MOTION } from "@/lib/story/motion";
import type { TextPosition } from "@/lib/story/types";

interface ScrimProps {
  strength: ScrimStrength;
  /** Where the text sits; the gradient follows it on phone and on desktop. */
  position: TextPosition;
  /** Override the phone gradient's shape (e.g. "lower" for top photos). */
  phoneShape?: ScrimPlacement;
  /**
   * How long a change of strength takes. Match the scene transition so the
   * scrim blends across a dissolve; 0 when something else (scroll) drives it.
   */
  transitionMs?: number;
}

/**
 * The darkening between a photo and its text: a base dim over everything and
 * a gradient behind the text. One scrim sits above both photos during a
 * dissolve, so it blends between strengths and never drops to zero.
 */
export function Scrim({
  strength,
  position,
  phoneShape,
  transitionMs = 0,
}: ScrimProps) {
  const transition =
    transitionMs > 0
      ? `opacity ${transitionMs}ms ${MOTION.ease.inOut}`
      : undefined;
  const gradient = { opacity: strength.text, transition };
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <div
        className="absolute inset-0 bg-scrim"
        style={{ opacity: strength.base, transition }}
      />
      {/* Phone (portrait) and desktop (landscape) gradients; one shows. */}
      <div
        className="absolute inset-0 md:hidden"
        style={{
          ...gradient,
          backgroundImage: SCRIM_GRADIENT[phoneShape ?? position.phone],
        }}
      />
      <div
        className="absolute inset-0 hidden md:block"
        style={{
          ...gradient,
          backgroundImage: SCRIM_GRADIENT[position.desktop],
        }}
      />
    </div>
  );
}
