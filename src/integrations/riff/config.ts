// integration: riff
//
// Riff's settings, and the switch. Safe on both sides: nothing secret here
// (the shared secret is read only in ./server.ts).
//
// - NEXT_PUBLIC_RIFF_ENABLED: "false" turns Riff off (read at build time, so
//   a change needs a redeploy). See index.ts for what that does.
// - RIFF_URL: which Riff this environment talks to (localhost:3000,
//   staging.letsriff.app, letsriff.app). Unset, Riff is off on the server.
// - RIFF_PHOTOS_URL: Riff's public photo storage, the only place a piece's
//   photos are fetched from (and resized for the receive page's picture).
// - RIFF_ANTENNA_SECRET: the shared secret (./server.ts).

/** Riff, unless turned off. On the server it also needs RIFF_URL. */
export const RIFF_ENABLED = process.env.NEXT_PUBLIC_RIFF_ENABLED !== "false";

/** Riff's address for this environment, or null (Riff off). Server only
 * (RIFF_URL isn't sent to the browser). */
export function riffUrl(): string | null {
  if (!RIFF_ENABLED) return null;
  return process.env.RIFF_URL?.trim().replace(/\/$/, "") || null;
}

/** Riff's public photo storage (RIFF_PHOTOS_URL), with a trailing slash,
 * or null (Riff off). Server only. */
export function riffPhotosUrl(): string | null {
  if (!RIFF_ENABLED) return null;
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
 * (src/lib/embed.ts), in CSP source form; none when Riff is off.
 * Production Antenna pairs with Riff's live site; previews and local dev
 * with Riff's staging and a Riff on this machine, as the two
 * RIFF_ANTENNA_SECRET values are paired.
 */
export function riffFramers(): string[] {
  if (!RIFF_ENABLED) return [];
  return process.env.VERCEL_ENV === "production"
    ? ["https://letsriff.app", "https://www.letsriff.app"]
    : ["https://staging.letsriff.app", "http://localhost:*"];
}
