import { ScenePhoto } from "@/components/scene/ScenePhoto";
import { Scrim } from "@/components/scene/Scrim";
import { DEFAULT_SCRIM } from "@/lib/story/scrim";
import { MOTION } from "@/lib/story/motion";
import { textBlockClasses, textFrameClasses } from "@/lib/story/text-layout";
import {
  coverDesktopAlign,
  coverTextPosition,
  type Media,
  type Story,
} from "@/lib/story/types";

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
}

/**
 * The opening page of a story: cover photo, title, author and an invitation
 * to begin. Tapping anywhere begins (the reader's tap zones sit above this).
 */
export function StoryCover({
  story,
  visible,
  coverMedia,
  reducedMotion,
}: StoryCoverProps) {
  const position = coverTextPosition(story);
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
      <div className={textFrameClasses(position, { wide: true })}>
        <div
          className={`${textBlockClasses(position, {
            desktopAlign: coverDesktopAlign(position.desktop.h),
          })} text-shadow-beat`}
        >
          <h1 className="type-display-cover text-ink md:type-display-cover-wide">
            {story.title}
          </h1>
          <p className="mt-3 type-ui-body text-ink-soft">by {story.byline}</p>
          {/* Room for the begin prompt below, so it never crowds the byline. */}
          <div aria-hidden className="h-10 md:h-0" />
        </div>
      </div>
      {/* The begin prompt sits apart from the title, at the bottom centre. */}
      <p className="absolute inset-x-0 bottom-0 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] text-center type-label text-ink text-shadow-beat md:pb-10">
        <span className="pointer-fine:hidden">Tap to begin</span>
        <span className="hidden pointer-fine:inline">
          Click or press space to begin
        </span>
      </p>
    </div>
  );
}
