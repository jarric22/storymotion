import {
  SCRIM_GRADIENT,
  type ScrimPlacement,
  type ScrimStrength,
} from "@/lib/story/scrim";
import { MOTION } from "@/lib/story/motion";

interface ScrimProps {
  strength: ScrimStrength;
  placement: ScrimPlacement;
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
export function Scrim({ strength, placement, transitionMs = 0 }: ScrimProps) {
  const transition =
    transitionMs > 0
      ? `opacity ${transitionMs}ms ${MOTION.ease.inOut}`
      : undefined;
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <div
        className="absolute inset-0 bg-black"
        style={{ opacity: strength.base, transition }}
      />
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: SCRIM_GRADIENT[placement],
          opacity: strength.text,
          transition,
        }}
      />
    </div>
  );
}
