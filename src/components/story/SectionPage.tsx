import { memo } from "react";
import { Scrim } from "@/components/scene/Scrim";
import { getMedia } from "@/lib/story/media";
import { MOTION } from "@/lib/story/motion";
import { sceneScrim } from "@/lib/story/scrim";
import { textBlockClasses, textFrameClasses } from "@/lib/story/text-layout";
import {
  desktopLineAlign,
  type Scene,
  sectionTextPosition,
  type Story,
  type TextPosition,
} from "@/lib/story/types";

/**
 * A section page: a title page that opens a part of the story ("PART 2",
 * then its title) over its photo, placed like the story's own title page
 * and darkened for the title. The scenes' darkening hides under it.
 */
function SectionPageView({
  story,
  scene,
  visible,
  position: placed,
}: {
  story: Story;
  scene: Scene;
  visible: boolean;
  /** Where the title sits, if not its saved place (dragging in the editor). */
  position?: TextPosition;
}) {
  const position = placed ?? sectionTextPosition(scene);
  const section = scene.settings.section;
  return (
    <div
      aria-hidden={!visible}
      className="pointer-events-none absolute inset-0"
      style={{
        opacity: visible ? 1 : 0,
        transition: `opacity ${MOTION.beatInMs}ms ${MOTION.ease.inOut}`,
      }}
    >
      <Scrim
        strength={sceneScrim(getMedia(story, scene.mediaId), scene)}
        position={position}
      />
      <div className={textFrameClasses(position, { wide: true })}>
        <div
          className={`${textBlockClasses(position, {
            desktopAlign: desktopLineAlign(position.desktop.h),
          })} text-shadow-beat`}
        >
          {section?.label && (
            <p className="mb-3 type-label text-ink-soft">{section.label}</p>
          )}
          <h2 className="type-display-cover text-ink desktop:type-display-cover-wide">
            {section?.title}
          </h2>
        </div>
      </div>
    </div>
  );
}

/** Memoized: Slide re-renders on every typed letter; this only changes with
 * its own props. */
export const SectionPage = memo(SectionPageView);
