import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { CountView } from "@/components/story/CountView";
import { EmbedReader } from "@/components/story/EmbedReader";
import { embedFramers } from "@/lib/embed";
import { liveStory } from "./live-story";

/**
 * The embed: a Live story's reader, for placing inside another site's page
 * (Riff's pieces first: the Riff × Antenna edition, opened full screen over
 * the piece from its cover player, `./cover`). Only the sites in
 * `src/lib/embed.ts` may frame it, and only they are messaged ("ready";
 * "close" with `?close=1`).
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
  searchParams,
}: PageProps<"/embed/[username]/[slug]">) {
  const { username, slug } = await params;
  const story = await liveStory(username, slug);
  if (!story) notFound();
  // ?close=1: the page around it (Riff's full-screen layer) wants a close
  // button. Without it, nothing changes: no button that does nothing.
  const { close } = await searchParams;
  return (
    <>
      <CountView storyId={story.id} framed />
      <EmbedReader
        story={story}
        close={close === "1"}
        framers={embedFramers()}
      />
    </>
  );
}
