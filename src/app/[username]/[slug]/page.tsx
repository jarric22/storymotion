import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ScrollReader } from "@/components/story/ScrollReader";
import { SlideReader } from "@/components/story/SlideReader";
import { getUser } from "@/lib/auth";
import { canRead, getStoryBySlug } from "@/lib/story/db";

/**
 * Hidden on production until publishing (build step 10): the photos
 * live only in the dev media bucket, and stories aren't public yet.
 */
const isProduction = process.env.VERCEL_ENV === "production";

/** The story, if this visitor may read it: live, or a draft they own. */
const readableStory = cache(async (slug: string) => {
  if (isProduction) return null;
  const [story, user] = await Promise.all([getStoryBySlug(slug), getUser()]);
  return story && canRead(story, user?.id) ? story : null;
});

export const viewport: Viewport = {
  // Fill the whole phone screen; the reader respects the safe areas itself.
  viewportFit: "cover",
  // `bg-sunken`, so the browser chrome matches the stage.
  themeColor: "#0a0a0c",
};

export async function generateMetadata({
  params,
}: PageProps<"/read/[slug]">): Promise<Metadata> {
  const story = await readableStory((await params).slug);
  return {
    title: story ? `${story.title} · Storymotion` : "Storymotion",
    robots: { index: false },
  };
}

export default async function ReadPage({ params }: PageProps<"/read/[slug]">) {
  const story = await readableStory((await params).slug);
  if (!story) notFound();
  return story.mode === "scroll" ? (
    <ScrollReader story={story} />
  ) : (
    <SlideReader story={story} />
  );
}
