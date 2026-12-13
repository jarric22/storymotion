import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { MovingCover } from "@/components/story/MovingCover";
import { liveStory } from "../live-story";

/**
 * The embed's moving cover: just the title page, drifting, for another
 * site to show at rest (Riff's edition, in the piece). It loads one photo
 * and none of the reader; the site's own tap opens the whole story (`..`)
 * full screen. Framed by the same sites as the embed (`next.config.ts`).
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
  searchParams,
}: PageProps<"/embed/[username]/[slug]/cover">) {
  const { username, slug } = await params;
  // ?film=off shows the photo clean, to compare the film look against.
  const { film } = await searchParams;
  const story = await liveStory(username, slug);
  if (!story) notFound();
  return <MovingCover story={story} film={film !== "off"} />;
}
