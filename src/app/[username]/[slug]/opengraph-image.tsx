import { readFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import { getStoryByLink } from "@/lib/story/db";
import { siteUrl } from "@/lib/site";
import { mediaUrl } from "@/lib/story/media";

export const alt = "A story on Antenna";
export const size = { width: 1200, height: 630 };
export const contentType = "image/jpeg";

/** The TV colour bars (DESIGN-SYSTEM.md → ColorBars), as the share card's
 * top edge, 8px tall. */
const BARS = [
  "#c9c6bf",
  "#f2d23c",
  "#4cc9d8",
  "#5cc46b",
  "#e2539f",
  "#e5483d",
  "#3f63e0",
];
const BARS_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="${size.width}" height="8">${BARS.map(
  (c, i) =>
    `<rect x="${(i * size.width) / BARS.length}" width="${size.width / BARS.length + 1}" height="8" fill="${c}"/>`
).join("")}</svg>`;

/** A JPEG small enough for every app's link preview (well under 300KB). */
const JPEG = { quality: 82, mozjpeg: true } as const;

/** How long browsers and Vercel's CDN keep an image. A story's cover image
 * for a day (a writer rarely changes it; it saves fetching and resizing the
 * cover on every unfurl); the site image only briefly, since a draft's link
 * gets its cover once it's Live. */
const CACHE = {
  story: "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
  site: "public, max-age=300, s-maxage=300",
};

/** How long to wait for the cover from storage before using the site image. */
const COVER_TIMEOUT_MS = 5000;

/**
 * A Live story's share preview (DESIGN-SYSTEM.md → Share preview), as
 * iMessage, Slack or a newsletter shows the link: the cover photo cropped
 * to 1200 × 630 around its focal point, with the colour bars along the top.
 * No words on it: the card under the image already shows the title and the
 * address. A draft, a story without a cover, a cover that can't be read,
 * or a link that isn't a story gets the site's own share image.
 */
export default async function Image({
  params,
}: {
  params: Promise<{ username: string; slug: string }>;
}) {
  const { username, slug } = await params;
  const story = await getStoryByLink(username.toLowerCase(), slug);
  const live = story?.status === "published" ? story : null;
  // A cover whose media row is gone counts as no cover.
  const cover = live?.media.find((m) => m.id === live.coverMediaId) ?? null;

  const photo = cover ? await coverBytes(mediaUrl(cover.storagePath)) : null;
  if (!cover || !photo) return siteImage();

  try {
    const { width = 0, height = 0 } = await sharp(photo).metadata();
    const scale = Math.max(size.width / width, size.height / height);
    const w = Math.max(size.width, Math.round(width * scale));
    const h = Math.max(size.height, Math.round(height * scale));
    const clamp = (v: number, max: number) =>
      Math.min(Math.max(Math.round(v), 0), max);
    const left = clamp(cover.focal.x * w - size.width / 2, w - size.width);
    const top = clamp(cover.focal.y * h - size.height / 2, h - size.height);
    const out = await sharp(photo)
      .resize(w, h)
      .extract({ left, top, width: size.width, height: size.height })
      .composite([{ input: Buffer.from(BARS_SVG), top: 0, left: 0 }])
      .jpeg(JPEG)
      .toBuffer();
    return jpeg(out, CACHE.story);
  } catch {
    return siteImage();
  }
}

/** The cover's bytes from storage, or null if they can't be fetched. */
async function coverBytes(url: string): Promise<Buffer | null> {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(COVER_TIMEOUT_MS),
    });
    return res.ok ? Buffer.from(await res.arrayBuffer()) : null;
  } catch {
    return null;
  }
}

/** The site's share image, as a JPEG like the story ones. The PNG is read
 * from disk (`next.config.ts` makes sure it ships with this route); if it
 * can't be, the site's own image address instead, so a link never unfurls
 * without a picture. */
async function siteImage(): Promise<Response> {
  try {
    const png = await readFile(
      join(process.cwd(), "src/app/opengraph-image.png")
    );
    return jpeg(await sharp(png).jpeg(JPEG).toBuffer(), CACHE.site);
  } catch {
    return Response.redirect(new URL("/opengraph-image.png", siteUrl()), 307);
  }
}

function jpeg(bytes: Buffer, cacheControl: string): Response {
  return new Response(new Uint8Array(bytes), {
    headers: { "Content-Type": "image/jpeg", "Cache-Control": cacheControl },
  });
}
