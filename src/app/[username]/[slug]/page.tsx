import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ScrollReader } from "@/components/story/ScrollReader";
import { SlideReader } from "@/components/story/SlideReader";
import { getUser } from "@/lib/auth";
import { canRead, getStoryByLink } from "@/lib/story/db";

/**
 * On production, until publishing (build step 10), stories aren't public:
 * only a story's owner can read it (their Preview).
 */
const isProduction = process.env.VERCEL_ENV === "production";

/**
 * The story, if this visitor may read it: live, or a draft they own. On
 * production, until publishing opens (build step 10), only its owner can:
 * the writer's own Preview works there, and nothing is public yet.
 */
const readableStory = cache(async (username: string, slug: string) => {
  const [story, user] = await Promise.all([
    // Usernames are stored lowercase, so /Jarric/… finds /jarric/….
    getStoryByLink(username.toLowerCase(), slug),
    getUser(),
  ]);
  if (!story) return null;
  if (isProduction) return user?.id === story.authorId ? story : null;
  return canRead(story, user?.id) ? story : null;
});

export const viewport: Viewport = {
  // Fill the whole phone screen; the reader respects the safe areas itself.
  viewportFit: "cover",
  // `bg-sunken`, so the browser chrome matches the stage.
  themeColor: "#0a0a0c",
};

export async function generateMetadata({
  params,
}: PageProps<"/[username]/[slug]">): Promise<Metadata> {
  const { username, slug } = await params;
  const story = await readableStory(username, slug);
  return {
    title: story ? `${story.title} · Storymotion` : "Storymotion",
    robots: { index: false },
  };
}

export default async function ReadPage({
  params,
}: PageProps<"/[username]/[slug]">) {
  const { username, slug } = await params;
  const story = await readableStory(username, slug);
  if (!story) notFound();
  return story.mode === "scroll" ? (
    <ScrollReader story={story} />
  ) : (
    <SlideReader story={story} />
  );
}
