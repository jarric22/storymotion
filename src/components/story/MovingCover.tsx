"use client";

import { ScenePhoto } from "@/components/scene/ScenePhoto";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { getMedia } from "@/lib/story/media";
import { MOTION, slideDriftMs } from "@/lib/story/motion";
import { scenePace, type Story } from "@/lib/story/types";
import { StoryCover } from "./StoryCover";

/**
 * A story's title page on its own, moving: the cover photo drifting under
 * the title and byline, and nothing else (no tap-through, no song, no other
 * photos). The light stand-in another site shows at rest (Riff's edition,
 * in the piece); a tap there opens the whole story, which starts on this
 * same page. When the cover is the first scene's photo it drifts at that
 * scene's pace, as it does when the story opens. Still for reduced motion.
 */
export function MovingCover({ story }: { story: Story }) {
  const reduced = usePrefersReducedMotion();
  const cover = getMedia(story, story.coverMediaId);
  const first = story.scenes[0];
  const coverIsFirstPhoto = first.mediaId === story.coverMediaId;
  return (
    <main
      className="fixed inset-0 overflow-hidden bg-bg-sunken select-none"
      aria-label={story.title}
    >
      {coverIsFirstPhoto && (
        <ScenePhoto
          media={cover}
          drift={
            reduced
              ? { kind: "none" }
              : {
                  kind: "time",
                  durationMs: slideDriftMs(first, scenePace(story, first)),
                  scale: MOTION.slideDriftScale,
                }
          }
        />
      )}
      <StoryCover
        story={story}
        visible
        coverMedia={coverIsFirstPhoto ? undefined : cover}
        reducedMotion={reduced}
        // The site around it says what a tap does.
        prompt={false}
      />
    </main>
  );
}
