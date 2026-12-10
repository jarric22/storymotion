import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { StoryEditor } from "@/components/editor/StoryEditor";
import { requireUser } from "@/lib/auth";
import { getEditableStory, storyPath } from "@/lib/story/db";

export const metadata: Metadata = {
  title: "Edit · Storymotion",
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
}: PageProps<"/edit/[storyId]">) {
  const user = await requireUser();
  const { storyId } = await params;
  if (!UUID.test(storyId)) notFound();
  const editable = await getEditableStory(user.id, storyId);
  if (!editable) notFound();
  return (
    <StoryEditor
      story={editable.story}
      savedAt={editable.savedAt}
      readHref={storyPath(editable.username, editable.story.slug)}
    />
  );
}
