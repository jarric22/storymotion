import { after, type NextRequest, NextResponse } from "next/server";
import { getSignedIn } from "@/lib/auth";
// integration: riff (a Riff piece isn't a post to send readers to)
import { originalPost } from "@/integrations/riff/config";
import { prisma } from "@/lib/prisma";
import { storyPath } from "@/lib/story/link";
import { isFromReader, isFromShare } from "@/lib/story/readers";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * The link at the end of a story: counts the click and sends the reader on,
 * to the story's original post, or, without one, where the writer writes.
 * Public on purpose (readers have no account). It only ever goes to an
 * address the writer saved, never one from the request, and
 * only from Antenna: followed from another site it opens the story, so an
 * Antenna address can't be passed around as cover for somewhere else.
 * Counted for Live stories only, and not the writer's own clicks; what's
 * kept is the story, the time and whether a share brought them, nothing
 * about the reader.
 */
export async function GET(
  request: NextRequest,
  { params }: RouteContext<"/go/[storyId]">
) {
  const { storyId } = await params;
  const story = UUID.test(storyId)
    ? await prisma.story.findUnique({
        where: { id: storyId },
        select: {
          slug: true,
          status: true,
          authorId: true,
          sourceUrl: true,
          author: { select: { username: true, linkUrl: true } },
        },
      })
    : null;
  const isOwner = !!story && (await getSignedIn())?.id === story.authorId;
  const live = story?.status === "published";

  const go = (to: string | URL) =>
    NextResponse.redirect(to, {
      status: 302,
      // Every click comes back here, and search engines leave it alone.
      headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
    });

  // A draft's link works for its writer (Preview) and no one else.
  if (!story || (!live && !isOwner)) return go(new URL("/", request.url));
  // Removed since this page was opened, or followed from another site: the
  // story itself.
  const { username, linkUrl } = story.author;
  const to = originalPost(story.sourceUrl) ?? linkUrl;
  const from = request.headers.get("sec-fetch-site");
  if (!to || from === "cross-site" || from === "same-site") {
    return go(new URL(storyPath(username, story.slug), request.url));
  }

  if (live && !isOwner && request.method === "GET" && isFromReader(request)) {
    // After the reader is on their way: counting never holds them up.
    const fromShare = isFromShare(request);
    after(() =>
      prisma.linkClick
        .create({ data: { storyId, fromShare } })
        .catch((error) => {
          console.error("A click wasn't counted:", error);
        })
    );
  }
  return go(to);
}
