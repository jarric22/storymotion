import {
  desktopScrimShape,
  phoneScrimShape,
  SCRIM_GRADIENT,
  type ScrimStrength,
} from "@/lib/story/scrim";
import { MOTION } from "@/lib/story/motion";
import type { TextPosition } from "@/lib/story/types";

interface ScrimProps {
  strength: ScrimStrength;
  /** Where the text sits; the gradient follows it on phone and on desktop. */
  position: TextPosition;
  /**
   * How long a change of strength takes. Match the scene transition so the
   * scrim blends across a dissolve; 0 when something else (scroll) drives it.
   */
  transitionMs?: number;
  /** Draw one screen's shape whatever the window (the editor's preview). */
  screen?: "phone" | "desktop";
}

/**
 * The darkening between a photo and its text: a base dim over everything and
 * a gradient behind the text. One scrim sits above both photos during a
 * dissolve, so it blends between strengths and never drops to zero.
 */
export function Scrim({
  strength,
  position,
  transitionMs = 0,
  screen,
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
        className={`absolute inset-0 ${screen === "desktop" ? "hidden" : screen === "phone" ? "" : "md:hidden"}`}
        style={{
          ...gradient,
          backgroundImage: SCRIM_GRADIENT[phoneScrimShape(position.phone)],
        }}
      />
      <div
        className={`absolute inset-0 ${screen === "desktop" ? "" : screen === "phone" ? "hidden" : "hidden md:block"}`}
        style={{
          ...gradient,
          backgroundImage: SCRIM_GRADIENT[desktopScrimShape(position.desktop)],
        }}
      />
    </div>
  );
}
