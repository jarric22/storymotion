"use client";

import { useRef } from "react";
import { plainText } from "@/lib/story/inline";
import { InlineText } from "./InlineText";
import { BEAT_FONTS } from "@/lib/story/beat-fonts";
import { MOTION } from "@/lib/story/motion";
import { textBlockClasses, textFrameClasses } from "@/lib/story/text-layout";
import type { BeatFont, TextPosition } from "@/lib/story/types";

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
}

/**
 * A beat of the story over its photo, in reading state (DESIGN-SYSTEM.md →
 * BeatOverlay). The photo and scrim come from the SceneStage underneath.
 *
 * A leaving beat only fades. An arriving beat either rises in or types in;
 * typed, each letter is its own piece, all laid out from the start, and
 * typing only makes the next one visible (`InlineText`), so the text never
 * reflows.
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
}: BeatOverlayProps) {
  const risen = useRef<HTMLParagraphElement | null>(null);
  const { className, wideClassName } = heading
    ? {
        className: "type-display-section",
        wideClassName: "desktop:type-display-section-wide",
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
        className={`${textBlockClasses(position)} ${className} ${wideClassName} whitespace-pre-line text-ink text-shadow-beat`}
        style={
          visible
            ? undefined
            : {
                opacity: 0,
                transition: `opacity ${MOTION.beatOutMs}ms ${MOTION.ease.in}`,
              }
        }
      >
        {/* A heading is Gloock: no italic or bold. */}
        <InlineText
          text={text}
          revealed={revealed}
          italic={!heading && BEAT_FONTS[font].italic}
          bold={!heading && BEAT_FONTS[font].bold}
        />
      </p>
      {/* Screen readers hear each beat once, whole, as it arrives. */}
      <p className="sr-only" aria-live="polite">
        {visible ? plainText(text) : ""}
      </p>
    </div>
  );
}
