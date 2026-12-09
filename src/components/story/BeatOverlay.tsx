"use client";

import { useRef } from "react";
import { BEAT_FONTS } from "@/lib/story/beat-fonts";
import { MOTION } from "@/lib/story/motion";
import { textBlockClasses, textFrameClasses } from "@/lib/story/text-layout";
import type { BeatFont, TextAlign, TextPosition } from "@/lib/story/types";

interface BeatOverlayProps {
  /** Identifies the beat; a new id is a new beat (it plays its entrance). */
  beatId: string;
  text: string;
  /** Characters visible so far while typing; omit to show the whole beat. */
  revealed?: number;
  /** False while the beat is leaving or before it arrives. */
  visible: boolean;
  /** Rise in on arrival (fade pace, or a beat revisited by going back). */
  rise: boolean;
  font: BeatFont;
  /** A chapter heading: set in the display face (Gloock), not the beat font. */
  heading?: boolean;
  position: TextPosition;
  align: TextAlign;
}

/**
 * A beat of the story over its photo, in reading state (DESIGN-SYSTEM.md →
 * BeatOverlay). The photo and scrim come from the SceneStage underneath.
 *
 * A leaving beat only fades. An arriving beat either rises in or types in;
 * while typing, the untyped rest of the line is laid out invisibly so the
 * text never reflows.
 */
export function BeatOverlay({
  beatId,
  text,
  revealed,
  visible,
  rise,
  font,
  heading = false,
  position,
  align,
}: BeatOverlayProps) {
  const risen = useRef<HTMLParagraphElement | null>(null);
  const shown = revealed ?? text.length;
  const { className, wideClassName } = heading
    ? {
        className: "type-display-section",
        wideClassName: "md:type-display-section-wide",
      }
    : BEAT_FONTS[font];

  return (
    <div className={textFrameClasses(position)}>
      <p
        key={beatId}
        aria-hidden
        ref={(el) => {
          // Once per beat: each beat is a fresh element (keyed above).
          if (!el || !visible || !rise || el === risen.current) return;
          risen.current = el;
          el.animate(
            [
              { opacity: 0, transform: `translateY(${MOTION.beatRisePx}px)` },
              { opacity: 1, transform: "translateY(0)" },
            ],
            { duration: MOTION.beatInMs, easing: MOTION.ease.out }
          );
        }}
        className={`${textBlockClasses(position, align)} ${className} ${wideClassName} whitespace-pre-line text-ink text-shadow-beat`}
        style={
          visible
            ? undefined
            : {
                opacity: 0,
                transition: `opacity ${MOTION.beatOutMs}ms ${MOTION.ease.in}`,
              }
        }
      >
        {text.slice(0, shown)}
        {shown < text.length && (
          <span className="opacity-0">{text.slice(shown)}</span>
        )}
      </p>
      {/* Screen readers hear each beat once, whole, as it arrives. */}
      <p className="sr-only" aria-live="polite">
        {visible ? text : ""}
      </p>
    </div>
  );
}
