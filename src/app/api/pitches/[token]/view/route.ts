import { type NextRequest, NextResponse } from "next/server";
import { getSignedIn } from "@/lib/auth";
import { canPitch, TOKEN } from "@/lib/pitch";
import { prisma } from "@/lib/prisma";
import { isFromReader } from "@/lib/story/readers";

/**
 * Someone with a pitch link opened its page, or (`{ read: true }`) the story
 * on it. Public on purpose: a writer has no account yet. Only the first time
 * of each is kept, never for the growth team themselves, and nothing about
 * who it was. Always the same empty answer.
 */
export async function POST(
  request: NextRequest,
  { params }: RouteContext<"/api/pitches/[token]/view">
) {
  const { token } = await params;
  const body: unknown = await request.json().catch(() => null);
  const read = (body as { read?: unknown } | null)?.read === true;
  if (TOKEN.test(token) && isFromReader(request) && !(await fromTeam())) {
    const now = new Date();
    const open = {
      token,
      claimedAt: null,
      story: { status: "draft" },
    } as const;
    await prisma.storyPitch.updateMany({
      where: { ...open, openedAt: null },
      data: { openedAt: now },
    });
    if (read) {
      await prisma.storyPitch.updateMany({
        where: { ...open, readAt: null },
        data: { readAt: now },
      });
    }
  }
  return new NextResponse(null, { status: 204 });
}

async function fromTeam(): Promise<boolean> {
  const user = await getSignedIn();
  if (!user) return false;
  const profile = await prisma.profile.findUnique({
    where: { id: user.id },
    select: { username: true, createdAt: true },
  });
  return !!profile && canPitch(profile);
}
