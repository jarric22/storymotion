import { ScenePhoto } from "@/components/scene/ScenePhoto";
import { Scrim } from "@/components/scene/Scrim";
import { DEFAULT_SCRIM } from "@/lib/story/scrim";
import { MOTION } from "@/lib/story/motion";
import { textBlockClasses, textFrameClasses } from "@/lib/story/text-layout";
import type { ReactNode } from "react";
import type { Media, Story, TextAlign } from "@/lib/story/types";

interface StoryCoverProps {
  story: Story;
  visible: boolean;
  /**
   * The cover photo, only when it differs from the first scene's. When it's
   * the same, the stage underneath already shows it and the reader goes
   * straight from cover to first line over one continuous photo.
   */
  coverMedia?: Media;
  reducedMotion: boolean;
  /**
   * The soundtrack card, for song-scored stories. It replaces "Tap to begin":
   * the reader begins from its buttons, not by tapping anywhere.
   */
  soundtrack?: ReactNode;
}

const ITEMS: Record<TextAlign, string> = {
  left: "items-start",
  center: "items-center",
  right: "items-end",
};

/**
 * The opening page of a story: cover photo, title, author and an invitation
 * to begin. A silent story begins on a tap anywhere (the reader's tap zones
 * sit above this); a song-scored story begins from its soundtrack card.
 */
export function StoryCover({
  story,
  visible,
  coverMedia,
  reducedMotion,
  soundtrack,
}: StoryCoverProps) {
  const position = story.settings.textPosition;
  const fadeMs = coverMedia ? MOTION.dissolveMs : MOTION.beatOutMs;
  return (
    <div
      className="pointer-events-none absolute inset-0"
      style={{
        opacity: visible ? 1 : 0,
        transition: `opacity ${fadeMs}ms ${MOTION.ease.inOut}`,
      }}
    >
      {coverMedia && (
        <>
          <ScenePhoto
            media={coverMedia}
            drift={
              reducedMotion
                ? { kind: "none" }
                : {
                    kind: "time",
                    durationMs: MOTION.slideDriftMinMs,
                    scale: MOTION.slideDriftScale,
                  }
            }
          />
          <Scrim strength={DEFAULT_SCRIM} position={position} />
        </>
      )}
      <div className={textFrameClasses(position)}>
        <div
          className={`${textBlockClasses(position, story.settings.textAlign)} text-shadow-beat`}
        >
          <h1 className="type-display-cover text-ink md:type-display-cover-wide">
            {story.title}
          </h1>
          <p className="mt-3 type-ui-body text-ink-soft">by {story.byline}</p>
          {soundtrack ? (
            // Above the tap zones, and only clickable while the cover shows.
            <div
              className={`relative z-10 flex flex-col ${ITEMS[story.settings.textAlign]} ${visible ? "pointer-events-auto" : ""}`}
            >
              {soundtrack}
            </div>
          ) : (
            <p className="mt-8 type-label text-ink-soft">
              <span className="pointer-fine:hidden">Tap to begin</span>
              <span className="hidden pointer-fine:inline">
                Click or press space to begin
              </span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
