"use client";

import { useStoredValue } from "./useStoredValue";
import type { MusicService } from "@/lib/music/links";
import type { Scoring, Story } from "@/lib/story/types";

export type Song = Extract<Scoring, { kind: "song" }>;

/**
 * The soundtrack state both readers share. The reader puts the song on in
 * their own app, comes back, and begins: "ready" lasts for this visit (a
 * reload on the way back still lands on Begin); the music service they chose
 * is kept across visits.
 */
export function useSoundtrack(story: Story) {
  const song =
    story.settings.scoring.kind === "song" ? story.settings.scoring : null;
  const [readyFlag, setReadyFlag] = useStoredValue(
    "session",
    `storymotion:song-ready:${story.slug}`
  );
  const [service, setService] = useStoredValue(
    "local",
    "storymotion:music-service"
  );

  return {
    song,
    ready: readyFlag === "1",
    preferred: (service === "apple" || service === "spotify"
      ? service
      : null) as MusicService | null,
    putItOn: (chosen: MusicService) => {
      setService(chosen);
      setReadyFlag("1");
    },
    changeApp: () => setReadyFlag("0"),
  };
}
