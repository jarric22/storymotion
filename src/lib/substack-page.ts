import "server-only";
import sharp from "sharp";
import { fetchRemote } from "@/lib/import/remote";

/** The logo's stored side: shown at 56px, sharp on phone screens. */
const LOGO_PX = 144;

/** One of a page's Open Graph tags, its entities read. */
function openGraph(html: string, property: string): string | null {
  const tag = html.match(
    new RegExp(`<meta\\b[^>]*\\bproperty="og:${property}"[^>]*>`, "i")
  )?.[0];
  const content = tag?.match(/\bcontent="([^"]*)"/i)?.[1];
  if (!content) return null;
  return content
    .replace(/&#(\d{1,7});/g, (_, n) => character(Number(n)))
    .replace(/&#x([\da-f]{1,6});/gi, (_, n) => character(parseInt(n, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

const character = (code: number) =>
  code <= 0x10ffff ? String.fromCodePoint(code) : "";

/**
 * What a Substack publication's home page says it is: its name ("Name |
 * Writer | Substack") and its logo. Null when the page isn't a Substack's
 * home (a site that only shows something from Substack isn't one).
 */
export function readPublication(
  html: string
): { name: string; image: string | null } | null {
  if (!html.includes("substackcdn.com")) return null;
  const title = openGraph(html, "title")?.split(" | ") ?? [];
  if (title.length < 2 || title.at(-1)?.trim() !== "Substack") return null;
  const name = title[0].trim().slice(0, 80);
  return name ? { name, image: openGraph(html, "image") } : null;
}

/**
 * A publication's logo as a small square WebP in a data URL (a few KB), kept
 * with the profile: readers' browsers never ask Substack for it, so nobody
 * is seen there before they choose to go. Null when there isn't one.
 */
export async function fetchLogo(image: string | null): Promise<string | null> {
  if (!image) return null;
  try {
    const result = await fetchRemote(new URL(image), {
      allow: (url) => url.hostname === "substackcdn.com",
      maxBytes: 3 * 1024 * 1024,
      timeoutMs: 8_000,
      accept: "image/webp,image/png,image/jpeg",
    });
    if (!result.ok) return null;
    const logo = await sharp(result.bytes, { failOn: "error" })
      .resize(LOGO_PX, LOGO_PX, { fit: "cover" })
      .webp({ quality: 80 })
      .toBuffer();
    return `data:image/webp;base64,${logo.toString("base64")}`;
  } catch {
    return null;
  }
}
