"use client";

import { PauseIcon, PlayIcon } from "@/components/ui/icons";

/**
 * The reader's pause / play for a Slide story that auto-plays: a quiet icon
 * button in the bottom-right corner, on a translucent chip over the photo.
 * Paused, the story moves by tapping, as with auto-play off.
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
      className="absolute right-3 bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] flex size-11 cursor-pointer items-center justify-center rounded-sm bg-bg/50 text-ink backdrop-blur-sm transition-colors hover:bg-bg/70 focus-visible:outline-2 focus-visible:outline-accent md:right-6 md:bottom-6"
    >
      {playing ? <PauseIcon /> : <PlayIcon />}
    </button>
  );
}
