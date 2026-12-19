import {
  appleMusicSearchUrl,
  parseMusicLink,
  splitSpotifyTitle,
  spotifySearchUrl,
} from "./links.ts";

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
  /**
   * Apple Music songs to choose from when the match isn't sure (none is
   * certain, or several are equally likely); `appleMusicUrl` is then the
   * best guess, or a search.
   */
  appleChoices?: AppleChoice[];
  /** What couldn't be found, in plain words, for the writer. */
  missing: string[];
}

/** One Apple Music song a writer can pick. */
export interface AppleChoice {
  url: string;
  title: string;
  artist: string;
  album?: string;
  year?: string;
}

const TIMEOUT_MS = 6000;

async function get(url: string): Promise<Response | null> {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { "User-Agent": "Mozilla/5.0 (compatible; Antenna)" },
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
  collectionName?: string;
  releaseDate?: string;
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

/** Letters and digits only, in any script, lower case and without
 * accents: "In The Sky" and "In the Sky" are the same artist; 米津玄師
 * stays itself. */
const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/\p{M}+/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, "");

/** An Apple title split from its bracketed tags: "Your Hand In Mine (With
 * Strings)" is "Your Hand In Mine", tags "With Strings". */
function splitAppleTitle(title: string): { base: string; tags: string } {
  let base = title;
  const tags: string[] = [];
  for (;;) {
    const m = base.match(/\s*[([]([^()[\]]*)[)\]]\s*$/);
    if (!m) break;
    tags.unshift(m[1]);
    base = base.slice(0, m.index);
  }
  return { base, tags: tags.join(" ") };
}

/** Words of a version or tag worth comparing ("Remastered 2011" →
 * "remaster"), years and filler left out. */
const versionWords = (s: string) =>
  s
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter((w) => w.length > 2 && !["the", "and", "from", "feat"].includes(w))
    .map((w) => w.slice(0, 6));

/** An album's name without its edition: "The Earth Is Not a Cold Dead
 * Place (Anniversary Edition)" → "theearthisnotacolddeadplace". */
const albumKey = (album: string) => norm(splitAppleTitle(album).base);

const choiceOf = (track: ItunesTrack): AppleChoice => ({
  url: appleSongUrl(track),
  title: track.trackName,
  artist: track.artistName,
  ...(track.collectionName && { album: track.collectionName }),
  ...(track.releaseDate && { year: track.releaseDate.slice(0, 4) }),
});

/** Up to this many songs offered when the match isn't sure. */
const MAX_CHOICES = 4;

/**
 * The Apple Music song for a title and artist (from Spotify). Searches with
 * the title's version dropped, then ranks the songs whose title and artist
 * match: the same version first, then the same album, then the plain song
 * over one with extra tags, then the album edition sharing the version (or
 * the standard edition over a deluxe). One clear winner is the match; a
 * tie, or only near misses by the same artist, are choices for the writer
 * (the best first), with a search link until one is picked; nothing by the
 * artist is a search link.
 */
export async function findAppleSong(
  title: string,
  artist: string,
  album?: string
): Promise<{ url: string; sure: boolean; choices: AppleChoice[] }> {
  const { base, version } = splitSpotifyTitle(title);
  const search = (term: string) =>
    itunes(
      `search?entity=song&limit=25&country=us&term=${encodeURIComponent(term)}`
    );
  const theirs = (list: ItunesTrack[]) =>
    list.filter((r) => norm(r.artistName) === norm(artist));
  let byArtist = theirs(await search(`${base} ${artist}`));
  // Nothing by the artist (a common title, "Intro"): try the whole title.
  if (!byArtist.length && version) {
    byArtist = theirs(await search(`${title} ${artist}`));
  }
  const want = versionWords(version ?? "");
  const scored = byArtist
    .map((track) => {
      const apple = splitAppleTitle(track.trackName);
      const tags = versionWords(apple.tags);
      const exact = norm(apple.base) === norm(base);
      let score = 0;
      // The more of the version's words it shares, the closer ("Live in
      // Buenos Aires" over plain "Live").
      score += 4 * want.filter((w) => tags.includes(w)).length;
      if (album && track.collectionName) {
        if (albumKey(track.collectionName) === albumKey(album)) score += 2;
      }
      if (!tags.length) score += 1;
      // The same song on several albums: the one whose edition shares the
      // version ("Remastered"), else the standard edition over a deluxe.
      const edition = versionWords(
        splitAppleTitle(track.collectionName ?? "").tags
      );
      if (want.length && want.some((w) => edition.includes(w))) score += 1;
      else if (!edition.length) score += 0.5;
      return { track, exact, score };
    })
    // Exact titles first, then by score; iTunes' own order breaks ties.
    .sort((a, b) => Number(b.exact) - Number(a.exact) || b.score - a.score);

  // What a writer would see of a song: two that look the same (Apple lists
  // some songs twice on one album) aren't a choice.
  const looks = (t: ItunesTrack) =>
    norm(
      `${t.trackName} ${t.collectionName ?? ""} ${t.releaseDate?.slice(0, 4)}`
    );
  const seen = new Set<string>();
  const choices = scored
    .filter((s) => !seen.has(looks(s.track)) && seen.add(looks(s.track)))
    .map((s) => choiceOf(s.track))
    .slice(0, MAX_CHOICES);

  const exact = scored.filter((s) => s.exact);
  const top = exact.filter((s) => s.score === exact[0]?.score);
  // A version that changes the song (Live, Acoustic, Radio Edit) must be
  // found to be sure; a remaster is the same recording.
  const strict = want.filter((w) => w !== "remast");
  const versionFound =
    !strict.length ||
    versionWords(splitAppleTitle(top[0]?.track.trackName ?? "").tags).some(
      (w) => strict.includes(w)
    );
  if (
    top.length &&
    versionFound &&
    top.every((s) => looks(s.track) === looks(top[0].track))
  ) {
    return { url: appleSongUrl(top[0].track), sure: true, choices };
  }
  // Not sure: a search until the writer picks one, never a guess readers
  // could be sent to.
  return { url: appleMusicSearchUrl(base, artist), sure: false, choices };
}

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
    // "Artist · Album · Song · 2003": the album breaks ties between
    // versions of the same song.
    const album = meta(html, "og:description")?.split(" · ")[1];

    if (song.title && song.artist) {
      const apple = await findAppleSong(song.title, song.artist, album);
      song.appleMusicUrl = apple.url;
      if (!apple.sure) song.appleChoices = apple.choices;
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
