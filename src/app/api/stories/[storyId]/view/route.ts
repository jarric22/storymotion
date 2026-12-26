import { type NextRequest, NextResponse } from "next/server";
import { getSignedIn } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isFromReader, isFromShare } from "@/lib/story/readers";
import { viewSource } from "@/lib/story/source";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** What the page sent (`src/lib/story/visit.ts`), or nothing usable. */
async function readBody(request: NextRequest) {
  const body: unknown = await request.json().catch(() => null);
  const { id, referrer } = (body ?? {}) as Record<string, unknown>;
  return {
    id: typeof id === "string" && UUID.test(id) ? id : null,
    referrer: typeof referrer === "string" ? referrer : null,
  };
}

/** Always the same empty answer, so it says nothing about a story. */
const done = () => new NextResponse(null, { status: 204 });

/**
 * A reader opened a story (`CountView`). Public on purpose: readers have no
 * account. Counted for Live stories only, and not the writer's own visits;
 * what's kept is the story, the time, the kind of place they came from and
 * whether a share brought them, nothing about the reader.
 */
export async function POST(
  request: NextRequest,
  { params }: RouteContext<"/api/stories/[storyId]/view">
) {
  const { storyId } = await params;
  const { id, referrer } = await readBody(request);
  if (!id || !UUID.test(storyId) || !isFromReader(request)) return done();
  const story = await prisma.story.findUnique({
    where: { id: storyId },
    select: {
      status: true,
      authorId: true,
      author: { select: { linkUrl: true, linkKind: true } },
    },
  });
  if (
    story?.status === "published" &&
    (await getSignedIn())?.id !== story.authorId
  ) {
    const { linkUrl, linkKind } = story.author;
    // The same visit sent twice is still one view.
    await prisma.storyView.createMany({
      data: {
        id,
        storyId,
        fromShare: isFromShare(request),
        source: viewSource({
          page: request.headers.get("referer"),
          referrer,
          agent: request.headers.get("user-agent"),
          substack: linkKind === "substack" ? linkUrl : null,
        }),
      },
      skipDuplicates: true,
    });
  }
  return done();
}

/**
 * The same visit reached the story's ending (`TheEnd`). Only a view already
 * counted can finish, so what isn't counted as a view (the writer's own
 * visits, a draft) isn't here either.
 */
export async function PATCH(
  request: NextRequest,
  { params }: RouteContext<"/api/stories/[storyId]/view">
) {
  const { storyId } = await params;
  const { id } = await readBody(request);
  if (id && UUID.test(storyId) && isFromReader(request)) {
    await prisma.storyView.updateMany({
      where: { id, storyId, finished: false },
      data: { finished: true },
    });
  }
  return done();
}
