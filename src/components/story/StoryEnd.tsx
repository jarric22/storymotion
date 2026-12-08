import { Button } from "@/components/ui/Button";
import { MOTION } from "@/lib/story/motion";
import type { Story } from "@/lib/story/types";
import { SoundtrackCredit } from "./SoundtrackCard";

interface StoryEndProps {
  story: Story;
  visible: boolean;
  onReadAgain: () => void;
}

/**
 * The closing card over the darkened last photo: title, author and
 * "Read again". Sharing is added here when publishing lands (build step 10).
 */
export function StoryEnd({ story, visible, onReadAgain }: StoryEndProps) {
  return (
    <div
      className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center"
      style={{
        opacity: visible ? 1 : 0,
        // Taps pass through to the reader's zones (left goes back to the
        // last line); only the button catches them.
        pointerEvents: "none",
        transition: `opacity ${MOTION.dissolveMs}ms ${MOTION.ease.inOut}`,
      }}
      aria-hidden={!visible}
    >
      <div aria-hidden className="absolute inset-0 bg-scrim opacity-60" />
      <div className="relative flex flex-col items-center text-shadow-beat">
        <p className="type-label text-ink-soft">The end</p>
        <h2 className="mt-4 type-display-cover text-ink md:type-display-cover-wide">
          {story.title}
        </h2>
        <p className="mt-3 type-ui-body text-ink-soft">by {story.byline}</p>
        {story.settings.scoring.kind === "song" && (
          <div className="mt-6">
            <SoundtrackCredit song={story.settings.scoring} />
          </div>
        )}
        <Button
          size="page"
          className={`mt-10 ${visible ? "pointer-events-auto" : ""}`}
          onClick={onReadAgain}
          tabIndex={visible ? 0 : -1}
        >
          Read again
        </Button>
      </div>
    </div>
  );
}
