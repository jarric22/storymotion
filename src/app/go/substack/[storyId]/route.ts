import { after, type NextRequest, NextResponse } from "next/server";
import { getSignedIn } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { storyPath } from "@/lib/story/db";
import { isFromReader } from "@/lib/story/readers";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * A story's link to its writer's Substack: counts the click and sends the
 * reader on. Public on purpose (readers have no account). It only ever goes
 * to the address saved on the writer's profile, never one from the request.
 * Counted for Live stories only, and not the writer's own clicks; what's
 * kept is the story and the time, nothing about the reader.
 */
export async function GET(
  request: NextRequest,
  { params }: RouteContext<"/go/substack/[storyId]">
) {
  const { storyId } = await params;
  const story = UUID.test(storyId)
    ? await prisma.story.findUnique({
        where: { id: storyId },
        select: {
          slug: true,
          status: true,
          authorId: true,
          author: { select: { username: true, substackUrl: true } },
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
  // Removed since this page was opened: back to the story.
  if (!story.author.substackUrl) {
    return go(
      new URL(storyPath(story.author.username, story.slug), request.url)
    );
  }

  if (live && !isOwner && request.method === "GET" && isFromReader(request)) {
    // After the reader is on their way: counting never holds them up.
    after(() =>
      prisma.substackClick.create({ data: { storyId } }).catch((error) => {
        console.error("A Substack click wasn't counted:", error);
      })
    );
  }
  return go(story.author.substackUrl);
}
