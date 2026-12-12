import { siApplemusic, siSpotify } from "simple-icons";
import type { MusicService } from "@/lib/music/links";

const MARKS: Record<MusicService, { path: string }> = {
  spotify: siSpotify,
  apple: siApplemusic,
};

/**
 * A music service's mark, single-colour in `currentColor` (from the CC0
 * simple-icons set), beside its name on Spotify / Apple Music buttons.
 * Decorative: the button carries the name.
 */
export function MusicServiceLogo({ service }: { service: MusicService }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden
      className="shrink-0"
    >
      <path d={MARKS[service].path} />
    </svg>
  );
}
