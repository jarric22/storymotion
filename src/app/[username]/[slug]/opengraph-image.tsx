import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { getStoryByLink } from "@/lib/story/db";
import { getMedia, mediaUrl } from "@/lib/story/media";

export const alt = "A story on Antenna";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** The TV colour bars (DESIGN-SYSTEM.md → ColorBars), as the share card's
 * top edge. */
const BARS = [
  "#c9c6bf",
  "#f2d23c",
  "#4cc9d8",
  "#5cc46b",
  "#e2539f",
  "#e5483d",
  "#3f63e0",
];

/**
 * A Live story's share preview (DESIGN-SYSTEM.md → Share preview), as
 * iMessage, Slack or a newsletter shows the link: the cover photo at its
 * focal point, full bleed, with the colour bars along the top. No words on
 * it: the card under the image already shows the title and the address.
 * A draft, a story without a cover, or a link that isn't a story gets the
 * site's own share image.
 */
export default async function Image({
  params,
}: {
  params: Promise<{ username: string; slug: string }>;
}) {
  const { username, slug } = await params;
  const story = await getStoryByLink(username.toLowerCase(), slug);
  const live = story?.status === "published" ? story : null;
  const cover = live ? getMedia(live, live.coverMediaId) : null;

  if (!cover) {
    const site = await readFile(
      join(process.cwd(), "src/app/opengraph-image.png")
    );
    return new Response(new Uint8Array(site), {
      headers: { "Content-Type": "image/png" },
    });
  }

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        position: "relative",
        background: "#0a0a0c",
      }}
    >
      <img
        src={mediaUrl(cover.storagePath)}
        alt=""
        width={1200}
        height={630}
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          objectFit: "cover",
          objectPosition: `${cover.focal.x * 100}% ${cover.focal.y * 100}%`,
        }}
      />
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 8,
          display: "flex",
        }}
      >
        {BARS.map((color) => (
          <div key={color} style={{ flex: 1, background: color }} />
        ))}
      </div>
    </div>,
    size
  );
}
