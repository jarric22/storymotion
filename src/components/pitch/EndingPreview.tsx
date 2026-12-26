"use client";

import { DeviceFrame } from "@/components/editor/DeviceFrame";
import { ScenePhoto } from "@/components/scene/ScenePhoto";
import { Scrim } from "@/components/scene/Scrim";
import { StoryEndContent } from "@/components/story/StoryEnd";
import type { ReaderLink } from "@/lib/reader-link";
import { getMedia } from "@/lib/story/media";
import { DEFAULT_SCRIM } from "@/lib/story/scrim";
import type { Story, TextPosition } from "@/lib/story/types";

/** A phone screen at the video's shape (9:16), so it matches the preview
 * beside it. */
const SCREEN = { width: 390, height: (390 * 16) / 9 };

/** The ending's words sit in the middle: the darkening follows them. */
const CENTRED: TextPosition = {
  phone: { v: "center", h: "center" },
  desktop: { v: "center", h: "center" },
};

/**
 * The story's ending on a phone screen (DESIGN-SYSTEM.md → Pitch page), as
 * its readers will get it once it's the writer's, on the video's 9:16
 * screen beside its preview: Slide's closing card over
 * the last photo, with the link back to their post. A picture of it: nothing
 * on it can be pressed, and it isn't a reader finishing.
 */
export function EndingPreview({
  story,
  ending,
}: {
  story: Story;
  ending?: ReaderLink;
}) {
  const last = story.scenes.at(-1);
  const photo = getMedia(story, last?.mediaId ?? story.coverMediaId ?? "");
  return (
    <figure className="flex flex-col gap-2">
      <div
        aria-hidden
        className="pointer-events-none relative aspect-[9/16] w-full select-none"
      >
        <DeviceFrame screen="phone" size={SCREEN}>
          <div className="absolute inset-0 bg-bg-sunken">
            <ScenePhoto media={photo} drift={{ kind: "none" }} />
            <Scrim strength={DEFAULT_SCRIM} position={CENTRED} />
            <div className="absolute inset-0 bg-scrim opacity-60" />
            <div className="absolute inset-0 flex flex-col items-center justify-center px-6">
              <StoryEndContent
                story={{ ...story, readerLink: ending }}
                actionLabel="Read again"
                onAction={() => {}}
                interactive={false}
              />
            </div>
          </div>
        </DeviceFrame>
      </div>
      <figcaption className="type-label text-ink-faint">
        {ending ? "THE ENDING · BACK TO YOUR POST" : "THE ENDING"}
      </figcaption>
    </figure>
  );
}
