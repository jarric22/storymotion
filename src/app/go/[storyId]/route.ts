import { after, type NextRequest, NextResponse } from "next/server";
import { getSignedIn } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { subscribeUrl } from "@/lib/reader-link";
import { storyPath } from "@/lib/story/db";
import { isFromReader } from "@/lib/story/readers";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * The link at the end of a story: counts the click and sends the reader on,
 * to the writer's site, or a publication's subscribe page (`?to=subscribe`).
 * Public on purpose (readers have no account). It only ever goes to the
 * address saved on the writer's profile, never one from the request, and
 * only from Antenna: followed from another site it opens the story, so an
 * Antenna address can't be passed around as cover for somewhere else.
 * Counted for Live stories only, and not the writer's own clicks; what's
 * kept is the story and the time, nothing about the reader.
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
          author: { select: { username: true, linkUrl: true, linkKind: true } },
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
  const { username, linkUrl, linkKind } = story.author;
  const from = request.headers.get("sec-fetch-site");
  if (!linkUrl || from === "cross-site" || from === "same-site") {
    return go(new URL(storyPath(username, story.slug), request.url));
  }

  if (live && !isOwner && request.method === "GET" && isFromReader(request)) {
    // After the reader is on their way: counting never holds them up.
    after(() =>
      prisma.linkClick.create({ data: { storyId } }).catch((error) => {
        console.error("A click wasn't counted:", error);
      })
    );
  }
  const subscribe =
    request.nextUrl.searchParams.get("to") === "subscribe" &&
    subscribeUrl(linkKind, linkUrl);
  return go(subscribe || linkUrl);
}
