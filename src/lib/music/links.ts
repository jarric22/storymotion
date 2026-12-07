/**
 * Music links. Storymotion never plays, embeds or controls a commercial
 * recording (PRD → Pillar 2); it only links to one in the reader's own app.
 * No imports, so this runs on the server, in the browser and in scripts.
 */

export type MusicService = "spotify" | "apple";

export interface MusicLink {
  service: MusicService;
  /** The track id on that service. */
  id: string;
  /** The link without tracking parameters (e.g. Spotify's `si`). */
  url: string;
}

/**
 * Recognise a Spotify or Apple Music track link and clean it. Returns null
 * for anything else (albums, playlists, other sites).
 */
export function parseMusicLink(input: string): MusicLink | null {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }

  if (url.hostname === "open.spotify.com") {
    // /track/<id>, sometimes with a locale prefix: /intl-fr/track/<id>
    const match = url.pathname.match(/\/track\/([A-Za-z0-9]{22})\b/);
    if (!match) return null;
    const id = match[1];
    return {
      service: "spotify",
      id,
      url: `https://open.spotify.com/track/${id}`,
    };
  }

  if (url.hostname === "music.apple.com") {
    // Song links: /us/song/<slug>/<id>, or an album link with ?i=<id>
    const song = url.pathname.match(/\/song\/(?:[^/]+\/)?(\d+)$/);
    const id = song?.[1] ?? url.searchParams.get("i");
    if (!id || !/^\d+$/.test(id)) return null;
    const country = url.pathname.split("/")[1] || "us";
    return {
      service: "apple",
      id,
      url: `https://music.apple.com/${country}/song/${id}`,
    };
  }

  return null;
}

const query = (title: string, artist: string) =>
  encodeURIComponent(`${title} ${artist}`.trim());

/** The "Open in YouTube" fallback: a search, which leaves Storymotion. */
export function youtubeSearchUrl(title: string, artist: string): string {
  return `https://www.youtube.com/results?search_query=${query(title, artist)}`;
}

/** Fallback when only an Apple Music link is known. */
export function spotifySearchUrl(title: string, artist: string): string {
  return `https://open.spotify.com/search/${query(title, artist)}`;
}

export const SERVICE_NAME: Record<MusicService, string> = {
  spotify: "Spotify",
  apple: "Apple Music",
};
