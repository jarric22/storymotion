import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { ScrollReader } from "@/components/story/ScrollReader";
import { SlideReader } from "@/components/story/SlideReader";
import { liveStory } from "./live-story";

/**
 * The embed: a Live story's reader, for placing inside another site's page
 * (Riff's pieces first: the Riff × Antenna edition, opened full screen over
 * the piece from its moving cover, `./cover`). Only the sites in
 * `next.config.ts` may frame it.
 */

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: "#0a0a0c",
};

export async function generateMetadata({
  params,
}: PageProps<"/embed/[username]/[slug]">): Promise<Metadata> {
  const { username, slug } = await params;
  const story = await liveStory(username, slug);
  return {
    title: story ? `${story.title} · Antenna` : "Antenna",
    // The story's own page is the one to share and find; not this one.
    robots: { index: false },
  };
}

export default async function EmbedPage({
  params,
}: PageProps<"/embed/[username]/[slug]">) {
  const { username, slug } = await params;
  const story = await liveStory(username, slug);
  if (!story) notFound();
  return story.mode === "scroll" ? (
    <ScrollReader story={story} credit />
  ) : (
    <SlideReader story={story} credit />
  );
}
