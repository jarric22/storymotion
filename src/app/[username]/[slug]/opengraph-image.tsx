import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import sharp, { type OverlayOptions } from "sharp";
import { getStoryByLink } from "@/lib/story/db";
import { siteUrl } from "@/lib/site";
import { mediaUrl } from "@/lib/story/media";
import { MOTION } from "@/lib/story/motion";
import { storySongs } from "@/lib/story/types";

export const alt = "A story on Antenna";
export const size = { width: 1200, height: 630 };
export const contentType = "image/jpeg";

/** The TV colour bars (DESIGN-SYSTEM.md → ColorBars), along the card's
 * bottom edge as on the cover player, 8px tall. */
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

/** How long browsers and Vercel's CDN keep an image: briefly, both. A
 * story's cover stops being served within minutes of the story being
 * unpublished or deleted (the route's Live check runs again), and a draft's
 * link gets its cover soon after it goes Live. */
const CACHE = {
  story: "public, max-age=300, s-maxage=300",
  site: "public, max-age=300, s-maxage=300",
};

/** How long to wait for the cover from storage before using the site image. */
const COVER_TIMEOUT_MS = 5000;

/** The cover player's colours (globals.css). */
const SUNKEN = "#0a0a0c";
const INK = "#f4f1ea";
const INK_SOFT = "#d8d4cc";

/** The card is the cover player (`MovingCover`) at about twice its wide
 * frame's size: 48px edges, a 120px play button, 128px song art. */
const EDGE = 48;
const ROW_BOTTOM = size.height - 56;
const ART = 128;

/**
 * A Live story's share preview (DESIGN-SYSTEM.md → Share preview), as
 * iMessage, Slack or a newsletter shows the link: a still of the cover
 * player. The cover photo cropped to 1200 × 630 around its focal point,
 * under the player's scanlines, vignette and darkening; the title top left
 * (Gloock); a round play button in the middle; READ WITH and the mark
 * bottom left, the first song's art bottom right; the colour bars along the
 * bottom. A draft, a story without a cover, a cover that can't be read, or
 * a link that isn't a story gets the site's own share image.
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

  const photo = cover ? await bytesOf(mediaUrl(cover.storagePath)) : null;
  if (!live || !cover || !photo) return siteImage();

  try {
    const { width = 0, height = 0 } = await sharp(photo).metadata();
    const scale = Math.max(size.width / width, size.height / height);
    const w = Math.max(size.width, Math.round(width * scale));
    const h = Math.max(size.height, Math.round(height * scale));
    const clamp = (v: number, max: number) =>
      Math.min(Math.max(Math.round(v), 0), max);
    const left = clamp(cover.focal.x * w - size.width / 2, w - size.width);
    const top = clamp(cover.focal.y * h - size.height / 2, h - size.height);

    const artPath = storySongs(live).find((s) => s.artworkPath)?.artworkPath;
    const [words, art] = await Promise.all([
      wordsLayer(live.title),
      artPath ? songArt(artPath) : null,
    ]);
    const layers: OverlayOptions[] = [
      { input: Buffer.from(effectsSvg(!words)), top: 0, left: 0 },
    ];
    if (words) layers.push({ input: words, top: 0, left: 0 });
    if (art) {
      layers.push({
        input: art,
        top: ROW_BOTTOM - ART,
        left: size.width - EDGE - ART,
      });
    }
    layers.push({
      input: Buffer.from(BARS_SVG),
      top: size.height - 8,
      left: 0,
    });

    const out = await sharp(photo)
      .resize(w, h)
      .extract({ left, top, width: size.width, height: size.height })
      .composite(layers)
      .jpeg(JPEG)
      .toBuffer();
    return jpeg(out, CACHE.story);
  } catch {
    return siteImage();
  }
}

/** The Antenna mark, white (DESIGN-SYSTEM.md → Logo), `height` tall. */
function markSvg(height: number) {
  const width = (height * 120) / 151;
  const i = INK;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="10 -26 120 151" width="${width}" height="${height}" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M58 42 a12 12 0 0 1 24 0 Z" fill="${i}"/><rect x="14" y="42" width="112" height="80" rx="18" stroke="${i}" stroke-width="9"/><line x1="32" y1="64" x2="108" y2="64" stroke="${i}" stroke-width="5"/><line x1="32" y1="82" x2="108" y2="82" stroke="${i}" stroke-width="5"/><line x1="32" y1="100" x2="76" y2="100" stroke="${i}" stroke-width="5"/><circle cx="87" cy="96.5" r="6" fill="${i}"/><line x1="70" y1="38" x2="50.7" y2="24.6" stroke="${i}" stroke-width="6"/><line x1="50.7" y1="24.6" x2="35.5" y2="14" stroke="${i}" stroke-width="4.5"/><line x1="35.5" y1="14" x2="24" y2="6" stroke="${i}" stroke-width="3"/><circle cx="24" cy="6" r="4.5" fill="${i}"/><line x1="70" y1="38" x2="84.3" y2="14.5" stroke="${i}" stroke-width="6"/><line x1="84.3" y1="14.5" x2="95.5" y2="-4" stroke="${i}" stroke-width="4.5"/><line x1="95.5" y1="-4" x2="104" y2="-18" stroke="${i}" stroke-width="3"/><circle cx="104" cy="-18" r="4.5" fill="${i}"/></svg>`;
}

/** The mark's size in the READ WITH row, and how far its TV's middle sits
 * down it (72%), to line up with the label. */
const MARK = 56;
const MARK_MIDDLE = 0.715;

/**
 * The cover player's treatment over the photo, as one SVG: scanlines, the
 * vignette, the darkening from the top (for the title) and from the bottom
 * (for the row), and the play button. With `mark`, the mark alone bottom
 * left (when the words couldn't be drawn).
 */
function effectsSvg(mark: boolean) {
  const { width: W, height: H } = size;
  const c = MOTION.cover;
  const gap = c.scanlineGapPx;
  const cx = W / 2;
  const cy = H / 2;
  const markLeft = mark
    ? `<g transform="translate(${EDGE} ${ROW_BOTTOM - MARK})">${markSvg(MARK)}</g>`
    : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
<defs>
<pattern id="scan" width="${W}" height="${gap}" patternUnits="userSpaceOnUse"><rect y="${gap - 1}" width="${W}" height="1" fill="${SUNKEN}" fill-opacity="${c.scanlineOpacity}"/></pattern>
<radialGradient id="vig" cx="50%" cy="50%" r="70.7%"><stop offset="50%" stop-color="${SUNKEN}" stop-opacity="0"/><stop offset="100%" stop-color="${SUNKEN}" stop-opacity="${c.vignette}"/></radialGradient>
<linearGradient id="bottom" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${SUNKEN}" stop-opacity="0.8"/><stop offset="0.4" stop-color="${SUNKEN}" stop-opacity="0.1"/><stop offset="1" stop-color="${SUNKEN}" stop-opacity="0"/></linearGradient>
<linearGradient id="top" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${SUNKEN}" stop-opacity="0.6"/><stop offset="1" stop-color="${SUNKEN}" stop-opacity="0"/></linearGradient>
</defs>
<rect width="${W}" height="${H}" fill="url(#scan)"/>
<rect width="${W}" height="${H}" fill="url(#vig)"/>
<rect width="${W}" height="${H}" fill="url(#bottom)"/>
<rect width="${W}" height="${H / 3}" fill="url(#top)"/>
<circle cx="${cx}" cy="${cy}" r="58.5" fill="${SUNKEN}" fill-opacity="0.55" stroke="${INK}" stroke-opacity="0.6" stroke-width="3"/>
<g transform="translate(${cx - 24} ${cy - 24}) scale(2)"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.6-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" fill="${INK}"/></g>
${markLeft}
</svg>`;
}

/** Fonts for the words, fetched from Google Fonts once per server (whole
 * font files: the story's own words never leave Antenna). Null when they
 * can't be had: the card goes without words. */
let fonts: Promise<{
  gloock: ArrayBuffer;
  plexMono: ArrayBuffer;
} | null> | null = null;
function loadFonts() {
  fonts ??= Promise.all([
    googleFont("Gloock", 400),
    googleFont("IBM Plex Mono", 500),
  ]).then(([gloock, plexMono]) =>
    gloock && plexMono ? { gloock, plexMono } : null
  );
  return fonts.then((loaded) => {
    // A failure is tried again next time.
    if (!loaded) fonts = null;
    return loaded;
  });
}

async function googleFont(
  family: string,
  weight: number
): Promise<ArrayBuffer | null> {
  try {
    // Asked plainly (no browser's user agent), Google answers with TrueType,
    // which the renderer reads.
    const css = await fetch(
      `https://fonts.googleapis.com/css2?family=${family.replace(/ /g, "+")}:wght@${weight}`,
      { signal: AbortSignal.timeout(COVER_TIMEOUT_MS) }
    ).then((r) => (r.ok ? r.text() : ""));
    const url = css.match(
      /src: url\((.+?)\) format\('(?:opentype|truetype)'\)/
    )?.[1];
    if (!url) return null;
    const res = await fetch(url, {
      signal: AbortSignal.timeout(COVER_TIMEOUT_MS),
    });
    return res.ok ? await res.arrayBuffer() : null;
  } catch {
    return null;
  }
}

/**
 * The card's words, as a transparent layer: the title top left (Gloock, up
 * to two lines, as the player's `display-page`), and along the bottom READ
 * WITH (the label face, `ink-soft`) with the mark beside it. Null when the
 * fonts can't be had.
 */
async function wordsLayer(title: string): Promise<Buffer | null> {
  const loaded = await loadFonts();
  if (!loaded) return null;
  const labelLine = 32;
  // The mark hangs so its TV's middle is level with the label's middle.
  const markTop = labelLine / 2 - MARK * MARK_MIDDLE;
  const image = new ImageResponse(
    <div
      style={{
        width: size.width,
        height: size.height,
        display: "flex",
        position: "relative",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: EDGE,
          left: EDGE,
          right: EDGE + 160,
          fontFamily: "Gloock",
          fontSize: 60,
          lineHeight: "68px",
          color: INK,
          textShadow: "0 2px 12px rgba(0,0,0,0.5)",
          display: "block",
          lineClamp: 2,
        }}
      >
        {title}
      </div>
      <div
        style={{
          position: "absolute",
          left: EDGE,
          top: ROW_BOTTOM - labelLine,
          height: labelLine,
          display: "flex",
          alignItems: "flex-start",
          gap: 16,
        }}
      >
        <span
          style={{
            fontFamily: "IBM Plex Mono",
            fontSize: 22,
            letterSpacing: "0.06em",
            textTransform: "uppercase",
            color: INK_SOFT,
            lineHeight: `${labelLine}px`,
          }}
        >
          Read with
        </span>
        <img
          alt=""
          width={(MARK * 120) / 151}
          height={MARK}
          src={`data:image/svg+xml;base64,${Buffer.from(markSvg(MARK)).toString("base64")}`}
          style={{ marginTop: markTop }}
        />
      </div>
    </div>,
    {
      ...size,
      fonts: [
        { name: "Gloock", data: loaded.gloock, weight: 400 },
        { name: "IBM Plex Mono", data: loaded.plexMono, weight: 500 },
      ],
    }
  );
  return Buffer.from(await image.arrayBuffer());
}

/** The song's cover art, 128px with the player's small rounding, or null. */
async function songArt(path: string): Promise<Buffer | null> {
  const bytes = await bytesOf(mediaUrl(path));
  if (!bytes) return null;
  try {
    const round = Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${ART}" height="${ART}"><rect width="${ART}" height="${ART}" rx="8" fill="#fff"/></svg>`
    );
    return await sharp(bytes)
      .resize(ART, ART, { fit: "cover" })
      .composite([{ input: round, blend: "dest-in" }])
      .png()
      .toBuffer();
  } catch {
    return null;
  }
}

/** A photo's bytes from storage, or null if they can't be fetched. */
async function bytesOf(url: string): Promise<Buffer | null> {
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
