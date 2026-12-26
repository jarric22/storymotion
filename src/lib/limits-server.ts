import "server-only";
import { prisma } from "@/lib/prisma";
import { MAX_PITCHES_PER_MEMBER, MAX_STORIES_PER_WRITER } from "./limits";

/**
 * A writer at the beta's story limit: as many stories as they can have,
 * drafts and Live alike, claimed ones too. Not for the growth team, who
 * have no limit on their own (check `canPitch` first).
 */
export async function storiesFull(userId: string): Promise<boolean> {
  const count = await prisma.story.count({ where: { authorId: userId } });
  return count >= MAX_STORIES_PER_WRITER;
}

/** A growth team member with as many unclaimed pitches as they can have. */
export async function pitchesFull(userId: string): Promise<boolean> {
  const count = await prisma.story.count({
    where: { authorId: userId, pitch: { claimedAt: null } },
  });
  return count >= MAX_PITCHES_PER_MEMBER;
}
