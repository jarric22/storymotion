// integration: riff
//
// Riff's settings. Nothing secret here (the shared secret is read only in
// ./server.ts), so next.config.ts and shared code can use it.
//
// - RIFF_URL: which Riff this environment talks to (localhost:3000,
//   staging.letsriff.app, letsriff.app).
// - RIFF_PHOTOS_URL: Riff's public photo storage, the only place a piece's
//   photos are fetched from (and resized for the receive page's picture).
// - RIFF_ANTENNA_SECRET: the shared secret (./server.ts).

/** Riff's address for this environment, or null (not set). Server only
 * (RIFF_URL isn't sent to the browser). */
export function riffUrl(): string | null {
  return process.env.RIFF_URL?.trim().replace(/\/$/, "") || null;
}

/** Riff's public photo storage (RIFF_PHOTOS_URL), with a trailing slash,
 * or null (not set). Server only. */
export function riffPhotosUrl(): string | null {
  const base = process.env.RIFF_PHOTOS_URL?.trim();
  return base ? base.replace(/\/?$/, "/") : null;
}

/** Whether a photo is on Riff's photo storage (https, under
 * RIFF_PHOTOS_URL): a piece's photos may be fetched from there. */
export function isRiffPhoto(url: URL): boolean {
  const base = riffPhotosUrl();
  if (!base) return false;
  try {
    const root = new URL(base);
    return (
      url.protocol === "https:" &&
      url.origin === root.origin &&
      url.pathname.startsWith(root.pathname)
    );
  } catch {
    return false;
  }
}

/**
 * Riff's addresses that may show a story's embed inside their pages
 * (src/lib/embed.ts), in CSP source form.
 * Production Antenna pairs with Riff's live site; previews and local dev
 * with Riff's staging and a Riff on this machine, as the two
 * RIFF_ANTENNA_SECRET values are paired.
 */
export function riffFramers(): string[] {
  return process.env.VERCEL_ENV === "production"
    ? ["https://letsriff.app", "https://www.letsriff.app"]
    : ["https://staging.letsriff.app", "http://localhost:*"];
}

/**
 * A Riff piece's id from its link (its public `/read/` or `/p/` page, a
 * story's `sourceUrl`, or its `/write/` page), or null when the link isn't
 * this environment's Riff.
 */
export function riffPieceId(link: string | undefined): string | null {
  const base = riffUrl();
  if (!link || !base) return null;
  try {
    const url = new URL(link);
    // Riff answers on its address with and without `www.` (letsriff.app
    // sends readers to www.letsriff.app): a link from either is Riff's.
    const bare = (host: string) => host.replace(/^www\./, "");
    const riff = new URL(base);
    if (url.protocol !== riff.protocol || url.port !== riff.port) return null;
    if (bare(url.hostname) !== bare(riff.hostname)) return null;
    const match = url.pathname.match(/^\/(?:p|read|write)\/([^/]+)\/?$/);
    return match ? decodeURIComponent(match[1]) : null;
  } catch {
    return null;
  }
}

/**
 * The original post readers can be sent to, from a story's `sourceUrl`:
 * never a Riff piece (it may be private, and the story goes back to it its
 * own way: Add to your Riff piece).
 */
export function originalPost(sourceUrl: string | null): string | null {
  if (!sourceUrl || riffPieceId(sourceUrl)) return null;
  // Another environment's Riff.
  return /^https?:\/\/([a-z\d-]+\.)*letsriff\.app(\/|$)/i.test(sourceUrl)
    ? null
    : sourceUrl;
}
