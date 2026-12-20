"use client";

import { PauseIcon, PlayIcon } from "@/components/ui/icons";

/**
 * The reader's pause / play for a story that auto-plays: a quiet icon
 * button in the top-right corner (Slide: under the progress bars), on a
 * translucent chip over the photo. Paused, a Slide story moves by tapping
 * and a Scroll story by scrolling, as with auto-play off.
 */
export function AutoPlayButton({
  playing,
  visible,
  onToggle,
}: {
  playing: boolean;
  visible: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      hidden={!visible}
      aria-label={playing ? "Pause auto-play" : "Play automatically"}
      className="absolute top-[calc(env(safe-area-inset-top)+1.5rem)] right-3 flex size-11 cursor-pointer items-center justify-center rounded-sm bg-bg/50 text-ink backdrop-blur-sm transition-colors hover:bg-bg/70 focus-visible:outline-2 focus-visible:outline-accent desktop:top-8 desktop:right-6"
    >
      {playing ? <PauseIcon /> : <PlayIcon />}
    </button>
  );
}
