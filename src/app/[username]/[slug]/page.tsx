import type { Metadata, Viewport } from "next";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import { cache } from "react";
import { CountView } from "@/components/story/CountView";
import { ScrollReader } from "@/components/story/ScrollReader";
import { SlideReader } from "@/components/story/SlideReader";
import { getSignedIn } from "@/lib/auth";
import { canRead, getStoryByLinkCached } from "@/lib/story/db";
import { readWriter, storyPath } from "@/lib/story/link";

/** The story, if this visitor may read it: Live, or a draft they own. Kept
 * between visits (`getStoryByLinkCached`); who's reading is asked only for
 * a draft. */
const readableStory = cache(async (username: string, slug: string) => {
  const story = await getStoryByLinkCached(username, slug);
  if (!story) return null;
  if (story.status === "published") return story;
  const user = await getSignedIn();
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
  const { username: writer, slug } = await params;
  // Usernames are stored lowercase, so /@Jarric/… finds /@jarric/….
  const { username } = readWriter(writer);
  const story = await readableStory(username, slug);
  if (!story) return { title: "Antenna", robots: { index: false } };
  const title = `${story.title} · Antenna`;
  const description = `A story by ${story.byline}`;
  return {
    title,
    description,
    // Not indexed by search engines during the pilot; shared links still
    // unfurl with a preview (Live stories only: the image route checks).
    robots: { index: false },
    ...(story.status === "published" && {
      openGraph: {
        type: "article",
        title: story.title,
        description,
        url: storyPath(username, slug),
        siteName: "Antenna",
      },
      twitter: {
        card: "summary_large_image",
        title: story.title,
        description,
      },
    }),
  };
}

export default async function ReadPage({
  params,
  searchParams,
}: PageProps<"/[username]/[slug]">) {
  const { username: writer, slug } = await params;
  const { username, at } = readWriter(writer);
  const story = await readableStory(username, slug);
  if (!story) notFound();
  // A link from before the "@": on to the new one, with whatever it carried
  // (`?from=share`).
  if (!at) {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(await searchParams)) {
      for (const v of [value ?? []].flat()) query.append(key, v);
    }
    permanentRedirect(
      `${storyPath(username, slug)}${query.size ? `?${query}` : ""}`
    );
  }
  // Nothing to show yet (a draft with no photos, or every scene removed):
  // its owner goes to the editor; anyone else finds nothing.
  if (!story.scenes.length || !story.coverMediaId) {
    const user = await getSignedIn();
    if (user?.id === story.authorId) redirect(`/edit/${story.id}`);
    notFound();
  }
  // A draft's address opens for its writer only: nothing to pass on.
  const sharePath =
    story.status === "published" ? storyPath(username, story.slug) : undefined;
  return (
    <>
      {story.status === "published" && <CountView storyId={story.id} />}
      {story.mode === "scroll" ? (
        <ScrollReader story={story} sharePath={sharePath} />
      ) : (
        <SlideReader story={story} sharePath={sharePath} />
      )}
    </>
  );
}
