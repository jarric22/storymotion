import { ScenePhoto } from "@/components/scene/ScenePhoto";
import { Scrim } from "@/components/scene/Scrim";
import { DEFAULT_SCRIM, sceneScrim } from "@/lib/story/scrim";
import { getMedia } from "@/lib/story/media";
import { MOTION } from "@/lib/story/motion";
import { textBlockClasses, textFrameClasses } from "@/lib/story/text-layout";
import {
  coverDesktopAlign,
  coverTextPosition,
  type Media,
  type Story,
  type TextPosition,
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
  /** The "Tap to begin" line (off in the editor's Story view). */
  prompt?: boolean;
  /** Where the title sits, if not its saved place (dragging in the editor). */
  position?: TextPosition;
  /**
   * The caller draws the cover photo itself (the embed's moving cover, which
   * breathes it): only the darkening, title and byline are drawn here.
   */
  photoDrawn?: boolean;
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
  prompt = true,
  position: placed,
  photoDrawn = false,
}: StoryCoverProps) {
  const position = placed ?? coverTextPosition(story);
  // The title page darkens for the title, not the first scene's text: its
  // own photo at the default strength, or the first scene's photo at that
  // scene's darkness (the stage's scene darkening is hidden underneath).
  const first = story.scenes[0];
  const strength = coverMedia
    ? DEFAULT_SCRIM
    : sceneScrim(getMedia(story, first.mediaId), first);
  const fadeMs = coverMedia ? MOTION.dissolveMs : MOTION.beatOutMs;
  return (
    <div
      className="pointer-events-none absolute inset-0"
      style={{
        opacity: visible ? 1 : 0,
        transition: `opacity ${fadeMs}ms ${MOTION.ease.inOut}`,
      }}
    >
      {coverMedia && !photoDrawn && (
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
        </>
      )}
      <Scrim strength={strength} position={position} />
      <div className={textFrameClasses(position, { wide: true })}>
        <div
          className={`${textBlockClasses(position, {
            desktopAlign: coverDesktopAlign(position.desktop.h),
          })} text-shadow-beat`}
        >
          <h1 className="type-display-cover text-ink desktop:type-display-cover-wide">
            {story.title}
          </h1>
          <p className="mt-3 type-ui-body text-ink-soft">by {story.byline}</p>
          {/* Room for the begin prompt below, so it never crowds the byline. */}
          <div aria-hidden className="h-10 desktop:h-0" />
        </div>
      </div>
      {/* The begin prompt sits apart from the title, at the bottom centre. */}
      {prompt && (
        <p className="absolute inset-x-0 bottom-0 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] text-center type-label text-ink text-shadow-beat desktop:pb-10">
          <span className="pointer-fine:hidden">Tap to begin</span>
          <span className="hidden pointer-fine:inline">
            Click or press space to begin
          </span>
        </p>
      )}
    </div>
  );
}
