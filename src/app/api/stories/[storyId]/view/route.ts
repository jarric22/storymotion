import { type NextRequest, NextResponse } from "next/server";
import { getSignedIn } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isFromReader, isFromShare } from "@/lib/story/readers";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * A reader opened a story (`CountView`). Public on purpose: readers have no
 * account. Counted for Live stories only, and not the writer's own visits;
 * what's kept is the story, the time and whether a share brought them,
 * nothing about the reader. Always the same empty answer, so it says nothing about a story.
 */
export async function POST(
  request: NextRequest,
  { params }: RouteContext<"/api/stories/[storyId]/view">
) {
  const { storyId } = await params;
  if (UUID.test(storyId) && isFromReader(request)) {
    const story = await prisma.story.findUnique({
      where: { id: storyId },
      select: { status: true, authorId: true },
    });
    if (
      story?.status === "published" &&
      (await getSignedIn())?.id !== story.authorId
    ) {
      await prisma.storyView.create({
        data: { storyId, fromShare: isFromShare(request) },
      });
    }
  }
  return new NextResponse(null, { status: 204 });
}
