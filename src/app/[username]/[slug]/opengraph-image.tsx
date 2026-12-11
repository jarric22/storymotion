import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { getStoryByLink } from "@/lib/story/db";
import { getMedia, mediaUrl } from "@/lib/story/media";

export const alt = "A story on Storymotion";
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
 * iMessage, Slack or a newsletter shows the link: its title page (the cover
 * at its focal point, darkened from the bottom-left), the title in Gloock,
 * the byline, the colour bars and the Storymotion name. A draft, or a link
 * that isn't a story, gets a plain Storymotion card.
 */
export default async function Image({
  params,
}: {
  params: Promise<{ username: string; slug: string }>;
}) {
  const { username, slug } = await params;
  const [story, gloock] = await Promise.all([
    getStoryByLink(username.toLowerCase(), slug),
    readFile(join(process.cwd(), "assets/fonts/Gloock-Regular.ttf")),
  ]);
  const live = story?.status === "published" ? story : null;
  const cover = live ? getMedia(live, live.coverMediaId) : null;

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        position: "relative",
        background: "#0a0a0c",
        color: "#f4f1ea",
      }}
    >
      {cover && (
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
      )}
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          backgroundImage:
            "linear-gradient(to top, rgba(0,0,0,0.88), rgba(0,0,0,0.35) 45%, rgba(0,0,0,0.05))",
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
      <div
        style={{
          position: "absolute",
          left: 64,
          right: 64,
          bottom: 56,
          display: "flex",
          flexDirection: "column",
          gap: 16,
        }}
      >
        <div
          style={{
            fontFamily: "Gloock",
            fontSize: live && live.title.length > 40 ? 64 : 80,
            lineHeight: 1.05,
            textShadow: "0 2px 16px rgba(0,0,0,0.5)",
          }}
        >
          {live ? live.title : "Storymotion"}
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            fontSize: 28,
            color: "#d8d4cc",
          }}
        >
          <span>{live ? `by ${live.byline}` : "Stories in motion"}</span>
          {live && (
            <span style={{ fontFamily: "Gloock", fontSize: 30 }}>
              Storymotion
            </span>
          )}
        </div>
      </div>
    </div>,
    {
      ...size,
      fonts: [{ name: "Gloock", data: gloock, style: "normal", weight: 400 }],
    }
  );
}
