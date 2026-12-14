// integration: riff (Riff is the one site allowed to frame the embed today)
import { riffFramers } from "../integrations/riff/config";

/**
 * The sites that may show a story's embed (`/embed/<username>/<slug>`)
 * inside their own pages: Riff (the Riff × Antenna edition; none when Riff
 * is off), and outside production Antenna itself. Read on the server
 * (VERCEL_ENV): `next.config.ts` turns it into the embed's
 * `frame-ancestors`, and the embed page hands it to the browser to check
 * whom it may message.
 *
 * In CSP source form: an origin, `http://localhost:*` (any port), or
 * `'self'` (Antenna itself).
 */
export function embedFramers(): string[] {
  const self = process.env.VERCEL_ENV === "production" ? [] : ["'self'"];
  const framers = [...self, ...riffFramers()];
  // Nobody may frame it: still a valid frame-ancestors.
  return framers.length ? framers : ["'none'"];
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
