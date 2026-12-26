import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { StoryEditor } from "@/components/editor/StoryEditor";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { siteUrl } from "@/lib/site";
// integration: riff (a story from a Riff piece)
import { originalPost } from "@/integrations/riff/config";
import { riffWriteUrl } from "@/integrations/riff/server";
import { getEditableStory } from "@/lib/story/db";

export const metadata: Metadata = {
  title: "Edit · Antenna",
  robots: { index: false },
};

export const viewport: Viewport = {
  // Fill the whole phone screen, as the reader does, so Story view and
  // Preview place words exactly as readers will see them. The editor keeps
  // clear of the notch and home indicator itself.
  viewportFit: "cover",
  // `bg`, so the browser chrome matches the Script.
  themeColor: "#111013",
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The script editor for one of the signed-in writer's own stories. */
export default async function EditPage({
  params,
  searchParams,
}: PageProps<"/edit/[storyId]">) {
  const user = await requireUser();
  const { storyId } = await params;
  if (!UUID.test(storyId)) notFound();
  const [editable, profile, pitch] = await Promise.all([
    getEditableStory(user.id, storyId),
    prisma.profile.findUnique({
      where: { id: user.id },
      select: { username: true },
    }),
    // One of theirs for another writer: back goes to Growth stories.
    prisma.storyPitch.findFirst({
      where: { storyId, pitchedById: user.id, claimedAt: null },
      select: { storyId: true },
    }),
  ]);
  if (!editable || !profile) notFound();
  return (
    <StoryEditor
      story={editable.story}
      savedAt={editable.savedAt}
      username={profile.username}
      siteUrl={siteUrl()}
      fromRiff={riffWriteUrl(editable.story.sourceUrl) !== null}
      // integration: riff (a Riff piece isn't a post to send readers to)
      post={
        editable.story.sourceUrl && !originalPost(editable.story.sourceUrl)
          ? null
          : (editable.story.sourceUrl ?? "")
      }
      // ?publish: opened from Your stories' Publish…, so the sheet is up.
      openPublish={(await searchParams).publish !== undefined}
      home={pitch ? "/stories/growth" : "/stories"}
    />
  );
}
