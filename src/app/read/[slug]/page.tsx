import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { ScrollReader } from "@/components/story/ScrollReader";
import { SlideReader } from "@/components/story/SlideReader";
import { getSeedStory } from "@/lib/story/seed";

/**
 * Hidden on production until publishing (build step 10): seed photos
 * live only in the dev media bucket, and stories aren't public yet.
 */
const isProduction = process.env.VERCEL_ENV === "production";

export const viewport: Viewport = {
  // Fill the whole phone screen; the reader respects the safe areas itself.
  viewportFit: "cover",
  // `bg-sunken`, so the browser chrome matches the stage.
  themeColor: "#0a0a0c",
};

export async function generateMetadata({
  params,
}: PageProps<"/read/[slug]">): Promise<Metadata> {
  const story = getSeedStory((await params).slug);
  return {
    title: story ? `${story.title} · Storymotion` : "Storymotion",
    robots: { index: false },
  };
}

export default async function ReadPage({ params }: PageProps<"/read/[slug]">) {
  if (isProduction) notFound();
  const story = getSeedStory((await params).slug);
  if (!story) notFound();
  return story.mode === "scroll" ? (
    <ScrollReader story={story} />
  ) : (
    <SlideReader story={story} />
  );
}
