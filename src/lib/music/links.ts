/**
 * Music links. Antenna never plays, embeds or controls a commercial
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
    // A country code leads the path when there is one (/us/song/…).
    const first = url.pathname.split("/")[1];
    const country = /^[a-z]{2}$/.test(first) ? first : "us";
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

/** Fallback when only an Apple Music link is known. */
export function spotifySearchUrl(title: string, artist: string): string {
  return `https://open.spotify.com/search/${query(title, artist)}`;
}

/** Fallback when the Apple Music song can't be pinned down. */
export function appleMusicSearchUrl(title: string, artist: string): string {
  return `https://music.apple.com/us/search?term=${query(title, artist)}`;
}

/** A link to a search, not to the song itself (either service). */
export function isSearchLink(url: string | undefined): boolean {
  return (
    !!url &&
    (url.startsWith("https://open.spotify.com/search/") ||
      url.startsWith("https://music.apple.com/us/search?"))
  );
}

/** Words Spotify's version endings use (Remastered 2011, Live at …, Radio
 * Edit, From "…", Acoustic Version), or a year. */
const VERSION =
  /\b(remaster(ed)?|live|edit|mix|remix|version|acoustic|from|demo|mono|stereo|instrumental|session|single|radio|unplugged|bonus|take|\d{4})\b/i;

/**
 * A Spotify title split from its version: "Your Hand In Mine - Remastered"
 * is "Your Hand In Mine", version "Remastered". Spotify adds these
 * (Remastered 2011, Live, Radio Edit, From "…"); Apple writes them in
 * brackets or not at all, so searching with one finds the wrong songs.
 */
export function splitSpotifyTitle(title: string): {
  base: string;
  version?: string;
} {
  const at = title.lastIndexOf(" - ");
  if (at <= 0) return { base: title };
  const version = title.slice(at + 3);
  // Only an ending that reads as a version: "Pt. 1 - The Beginning" is
  // the title itself.
  if (!VERSION.test(version)) return { base: title };
  return { base: title.slice(0, at), version };
}

export const SERVICE_NAME: Record<MusicService, string> = {
  spotify: "Spotify",
  apple: "Apple Music",
};
