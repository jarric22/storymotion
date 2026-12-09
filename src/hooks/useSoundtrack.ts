"use client";

import { useStoredValue } from "./useStoredValue";
import type { MusicService } from "@/lib/music/links";

/**
 * The state of one song page, which both readers share. The reader puts the
 * song on in their own app, comes back, and carries on: "ready" lasts for
 * this visit and this song page (a reload on the way back still lands on
 * Begin or Continue); the music service they chose is kept across visits.
 */
export function useSoundtrack(storySlug: string, songPageId: string | null) {
  const [readyFlag, setReadyFlag] = useStoredValue(
    "session",
    `storymotion:song-ready:${storySlug}:${songPageId ?? ""}`
  );
  const [service, setService] = useStoredValue(
    "local",
    "storymotion:music-service"
  );

  return {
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
