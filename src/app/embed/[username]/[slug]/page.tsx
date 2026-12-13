import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ScrollReader } from "@/components/story/ScrollReader";
import { SlideReader } from "@/components/story/SlideReader";
import { siteUrl } from "@/lib/site";
import { getStoryByLink } from "@/lib/story/db";

/**
 * The embed: a Live story's reader, for placing inside another site's page
 * (Riff's pieces first: the Riff × Antenna edition). Only the sites in
 * `next.config.ts` may frame it. Live stories only, never a draft, even
 * for its owner: what's embedded is what anyone can read.
 */
const liveStory = cache(async (username: string, slug: string) => {
  // Usernames are stored lowercase, so /embed/Jarric/… finds jarric.
  const story = await getStoryByLink(username.toLowerCase(), slug);
  return story?.status === "published" ? story : null;
});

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
  const openUrl = `${siteUrl()}/${username.toLowerCase()}/${slug}`;
  return story.mode === "scroll" ? (
    <ScrollReader story={story} openUrl={openUrl} />
  ) : (
    <SlideReader story={story} openUrl={openUrl} />
  );
}
