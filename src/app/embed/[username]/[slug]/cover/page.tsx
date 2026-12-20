import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { MovingCover } from "@/components/story/MovingCover";
import { getCover } from "@/lib/story/media";
import { storySongs } from "@/lib/story/types";
import { liveStory } from "../live-story";

/**
 * The embed's cover player: the story's cover photo, breathing, with a
 * play button and "Read with" Antenna, for another site to show at rest (Riff's edition, in the
 * piece). It loads one photo and none of the reader; the site's own tap
 * opens the whole story (`..`) full screen, from its start. Framed by the same sites as the embed (`next.config.ts`).
 */

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: "#0a0a0c",
};

export async function generateMetadata({
  params,
}: PageProps<"/embed/[username]/[slug]/cover">): Promise<Metadata> {
  const { username, slug } = await params;
  const story = await liveStory(username, slug);
  return {
    title: story ? `${story.title} · Antenna` : "Antenna",
    robots: { index: false },
  };
}

export default async function EmbedCoverPage({
  params,
}: PageProps<"/embed/[username]/[slug]/cover">) {
  const { username, slug } = await params;
  const story = await liveStory(username, slug);
  if (!story) notFound();
  // Only what it shows goes to the browser: never the story's words.
  return (
    <MovingCover
      title={story.title}
      cover={getCover(story)}
      artwork={storySongs(story).find((s) => s.artworkPath)?.artworkPath}
    />
  );
}
