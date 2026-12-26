"use server";

import { revalidatePath } from "next/cache";
import { getUser } from "@/lib/auth";
import { MAX_STORIES_PER_WRITER } from "@/lib/limits";
import { canPitch, getPitch } from "@/lib/pitch";
import { prisma } from "@/lib/prisma";
import { refreshStoryLinks } from "@/lib/story/db";
import { firstFree } from "@/lib/story/slug";
import { takenSlugs } from "@/lib/story/slug-server";
import { hasSomethingToRead } from "@/lib/story/types";

/*
 * Like the editor's actions, these answer "signed-out" rather than
 * redirecting; ownership is checked on every query.
 */

export type ClaimResult =
  | { ok: true; storyId: string }
  | {
      ok: false;
      reason: "signed-out" | "own" | "taken" | "gone" | "limit" | "failed";
    };

/**
 * Make a pitched story yours: it moves, whole, to the signed-in writer's
 * account (its photos are filed by story, so they stay put). Once only: the
 * move happens only while it's a draft, still with whoever pitched it.
 */
export async function claimStory(token: string): Promise<ClaimResult> {
  const user = await getUser();
  if (!user) return { ok: false, reason: "signed-out" };
  const [pitch, profile] = await Promise.all([
    getPitch(token),
    prisma.profile.findUnique({
      where: { id: user.id },
      select: { username: true, createdAt: true },
    }),
  ]);
  if (!profile) return { ok: false, reason: "failed" };
  if (!pitch) return { ok: false, reason: "gone" };
  const { story, username: from } = pitch;
  if (story.authorId === user.id) {
    // Theirs already: claimed a moment ago (a double tap, another tab), or
    // it's their own pitch.
    return pitch.claimed
      ? { ok: true, storyId: story.id }
      : { ok: false, reason: "own" };
  }
  if (pitch.claimed) return { ok: false, reason: "taken" };
  // Its photos or scenes were taken out meanwhile: the link isn't working,
  // not claimed.
  if (!hasSomethingToRead(story.coverMediaId, story.scenes)) {
    return { ok: false, reason: "gone" };
  }
  if (canPitch(profile)) return { ok: false, reason: "own" };
  if (
    (await prisma.story.count({ where: { authorId: user.id } })) >=
    MAX_STORIES_PER_WRITER
  ) {
    return { ok: false, reason: "limit" };
  }

  const taken = await takenSlugs(user.id, story.slug);
  // Another story can take the same slug meanwhile: then the next free one.
  for (let attempt = 0; attempt < 5; attempt++) {
    const slug = firstFree(story.slug, taken);
    try {
      const count = await prisma.$transaction(async (tx) => {
        const { count } = await tx.story.updateMany({
          where: { id: story.id, authorId: story.authorId, status: "draft" },
          data: { authorId: user.id, slug },
        });
        if (count) {
          // For Growth stories: as it was, since it's the writer's now.
          await tx.storyPitch.update({
            where: { storyId: story.id },
            data: {
              claimedAt: new Date(),
              writer: story.byline,
              title: story.title,
            },
          });
        }
        return count;
      });
      if (!count) return { ok: false, reason: "taken" };
      refreshStoryLinks(from, story.slug);
      refreshStoryLinks(profile.username, slug);
      revalidatePath("/stories");
      return { ok: true, storyId: story.id };
    } catch (error) {
      const clash =
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "P2002";
      if (!clash) return { ok: false, reason: "failed" };
      taken.add(slug);
    }
  }
  return { ok: false, reason: "failed" };
}
