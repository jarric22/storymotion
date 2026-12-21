import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { buttonClasses } from "@/components/ui/Button";
import { ColorBars } from "@/components/ui/ColorBars";
import { requireUser } from "@/lib/auth";
import { siteUrl } from "@/lib/site";
import { getEditableStory } from "@/lib/story/db";
import { hasSomethingToRead } from "@/lib/story/types";
// integration: reel (src/integrations/reel)
import { ReelMaker } from "@/integrations/reel/ReelMaker";

export const metadata: Metadata = {
  title: "Share as video · Antenna",
  robots: { index: false },
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Share as video, for one of the signed-in writer's own Live stories. */
export default async function ReelPage({
  params,
}: PageProps<"/reel/[storyId]">) {
  const user = await requireUser();
  const { storyId } = await params;
  if (!UUID.test(storyId)) notFound();
  const editable = await getEditableStory(user.id, storyId);
  if (!editable) notFound();
  const { story, username } = editable;

  // The reel ends on the story's link: it has to be Live.
  if (
    story.status !== "published" ||
    !hasSomethingToRead(story.coverMediaId, story.scenes)
  ) {
    return (
      <div className="flex min-h-dvh flex-col">
        <ColorBars />
        <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-6 px-4 pb-[10vh]">
          <h1 className="type-display-cover">Publish it first</h1>
          <p className="type-ui-body text-ink-muted">
            Videos are made from Live stories, so whoever watches one can go and
            read the whole thing.
          </p>
          <Link
            href={`/edit/${story.id}?publish`}
            className={`${buttonClasses("primary", "tool")} w-full`}
          >
            Publish…
          </Link>
        </main>
      </div>
    );
  }

  return <ReelMaker story={story} username={username} siteUrl={siteUrl()} />;
}
