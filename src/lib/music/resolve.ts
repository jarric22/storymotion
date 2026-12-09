import { parseMusicLink, spotifySearchUrl } from "./links.ts";

/**
 * Fill in a song from a Spotify or Apple Music link: title, artist, cover
 * art, and the matching link on the other service. Server-side only (it
 * fetches other sites). Uses public, keyless sources:
 *
 * - Spotify: the track page's link-preview metadata (Open Graph tags).
 * - Apple: the iTunes Search / Lookup API.
 *
 * Every lookup has a timeout; whatever is found is returned, so a writer can
 * fill in the rest by hand.
 */

export interface ResolvedSong {
  title?: string;
  artist?: string;
  /** Remote cover art. Copy it into the media bucket before storing. */
  artworkUrl?: string;
  spotifyUrl?: string;
  appleMusicUrl?: string;
  /** What couldn't be found, in plain words, for the writer. */
  missing: string[];
}

const TIMEOUT_MS = 6000;

async function get(url: string): Promise<Response | null> {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { "User-Agent": "Mozilla/5.0 (compatible; Storymotion)" },
    });
    return res.ok ? res : null;
  } catch {
    return null;
  }
}

/** Decode the handful of HTML entities that appear in meta tags. */
const decode = (s: string) =>
  s
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");

function meta(html: string, key: string): string | undefined {
  const re = new RegExp(
    `<meta[^>]+(?:property|name)="${key}"[^>]+content="([^"]*)"`,
    "i"
  );
  const value = html.match(re)?.[1];
  return value ? decode(value) : undefined;
}

interface ItunesTrack {
  trackId: number;
  trackName: string;
  artistName: string;
  trackViewUrl: string;
  artworkUrl100?: string;
}

/** Ask iTunes for bigger art than its default 100px thumbnail. */
const bigArt = (url?: string) => url?.replace(/\/\d+x\d+bb\./, "/600x600bb.");

/**
 * The song's own page on Apple Music (`/song/<name>/<id>`), not the album
 * page with the track picked out (`/album/…?i=<id>`): on the web an album
 * page's Preview plays its first track. Both open the song in the Music app.
 */
function appleSongUrl(track: ItunesTrack): string {
  const country = new URL(track.trackViewUrl).pathname.split("/")[1] || "us";
  const slug =
    track.trackName
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "song";
  return `https://music.apple.com/${country}/song/${slug}/${track.trackId}`;
}

async function itunes(path: string): Promise<ItunesTrack[]> {
  const res = await get(`https://itunes.apple.com/${path}`);
  if (!res) return [];
  try {
    const data = (await res.json()) as { results?: ItunesTrack[] };
    return (data.results ?? []).filter((r) => r.trackViewUrl);
  } catch {
    return [];
  }
}

const same = (a: string, b: string) =>
  a.localeCompare(b, undefined, { sensitivity: "base" }) === 0;

export async function resolveSong(link: string): Promise<ResolvedSong | null> {
  const parsed = parseMusicLink(link);
  if (!parsed) return null;
  const song: ResolvedSong = { missing: [] };

  if (parsed.service === "spotify") {
    song.spotifyUrl = parsed.url;
    const page = await get(parsed.url);
    const html = page ? await page.text() : "";
    song.title = meta(html, "og:title");
    song.artist = meta(html, "music:musician_description");
    song.artworkUrl = meta(html, "og:image");

    if (song.title && song.artist) {
      const results = await itunes(
        `search?entity=song&limit=10&country=us&term=${encodeURIComponent(
          `${song.title} ${song.artist}`
        )}`
      );
      // Prefer an exact title and artist match over live or alternate takes.
      const match =
        results.find(
          (r) =>
            same(r.trackName, song.title!) && same(r.artistName, song.artist!)
        ) ?? results.find((r) => same(r.artistName, song.artist!));
      if (match) song.appleMusicUrl = appleSongUrl(match);
    }
  } else {
    song.appleMusicUrl = parsed.url;
    const [track] = await itunes(`lookup?id=${parsed.id}&entity=song`);
    if (track) {
      song.title = track.trackName;
      song.artist = track.artistName;
      song.artworkUrl = bigArt(track.artworkUrl100);
      song.appleMusicUrl = appleSongUrl(track);
      // No keyless way to find the exact Spotify track: link to a search.
      song.spotifyUrl = spotifySearchUrl(track.trackName, track.artistName);
    }
  }

  if (!song.title) song.missing.push("the song title");
  if (!song.artist) song.missing.push("the artist");
  if (!song.artworkUrl) song.missing.push("the cover art");
  if (!song.spotifyUrl) song.missing.push("a Spotify link");
  if (!song.appleMusicUrl) song.missing.push("an Apple Music link");
  return song;
}
