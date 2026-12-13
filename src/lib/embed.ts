/**
 * The sites that may show a story's embed (`/embed/<username>/<slug>`)
 * inside their own pages: Riff (the Riff × Antenna edition). Production
 * Antenna pairs with Riff's live site; previews and local dev with Riff's
 * staging and a Riff running on this machine, as the two RIFF_ANTENNA_SECRET
 * values are paired. Read on the server (VERCEL_ENV): `next.config.ts`
 * turns it into the embed's `frame-ancestors`, and the embed page hands it
 * to the browser to check whom it may message.
 *
 * In CSP source form: an origin, `http://localhost:*` (any port), or
 * `'self'` (Antenna itself).
 */
export function embedFramers(): string[] {
  return process.env.VERCEL_ENV === "production"
    ? ["https://letsriff.app", "https://www.letsriff.app"]
    : ["'self'", "https://staging.letsriff.app", "http://localhost:*"];
}

/**
 * Whether a page at `origin` is one of the `framers` (as `embedFramers`
 * lists them). `self` is this page's own origin, for `'self'`.
 */
export function isEmbedFramer(
  origin: string,
  framers: string[],
  self: string
): boolean {
  return framers.some((framer) => {
    if (framer === "'self'") return origin === self;
    if (framer.endsWith(":*")) {
      // Any port on that host (or none).
      const host = framer.slice(0, -2);
      return origin === host || origin.startsWith(`${host}:`);
    }
    return origin === framer;
  });
}

/** What the embed tells the page around it. No story data, ever. */
export type EmbedMessage =
  { source: "antenna"; type: "ready" } | { source: "antenna"; type: "close" };
