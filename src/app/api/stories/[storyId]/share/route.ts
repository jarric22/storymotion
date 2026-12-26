import { type NextRequest, NextResponse } from "next/server";
import { getSignedIn } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isFromReader } from "@/lib/story/readers";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * A reader shared a story from its ending (`ShareButton`). Public on
 * purpose, and counted like a view: Live stories only, and not the writer's
 * own; what's kept is the story and the time, nothing about the reader or
 * who they sent it to. Always the same empty answer.
 */
export async function POST(
  request: NextRequest,
  { params }: RouteContext<"/api/stories/[storyId]/share">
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
      await prisma.storyShare.create({ data: { storyId } });
    }
  }
  return new NextResponse(null, { status: 204 });
}
