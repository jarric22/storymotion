"use server";

import { revalidatePath } from "next/cache";
import { getSignedIn, getUser } from "@/lib/auth";
import { MAX_STORIES_PER_WRITER } from "@/lib/limits";
import {
  canPitch,
  getPitch,
  pitchPath,
  pitchTokenFor,
  stillPitched,
} from "@/lib/pitch";
import { prisma } from "@/lib/prisma";
import { siteUrl } from "@/lib/site";
import { refreshStoryLinks } from "@/lib/story/db";
import { firstFree } from "@/lib/story/slug";
import { takenSlugs } from "@/lib/story/slug-server";
import { hasSomethingToRead } from "@/lib/story/types";

/*
 * Like the editor's actions, these answer "signed-out" rather than
 * redirecting; ownership is checked on every query.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type PitchLinkResult =
  | { ok: true; url: string }
  | { ok: false; reason: "signed-out" | "not-found" | "empty" };

/** The pitch link for one of your own stories (only for who can pitch). */
export async function getPitchLink(storyId: string): Promise<PitchLinkResult> {
  const user = await getSignedIn();
  if (!user) return { ok: false, reason: "signed-out" };
  if (!UUID.test(storyId)) return { ok: false, reason: "not-found" };
  const story = await prisma.story.findFirst({
    where: { id: storyId, authorId: user.id, author: stillPitched },
    select: { id: true, _count: { select: { scenes: true } } },
  });
  if (!story) return { ok: false, reason: "not-found" };
  if (!story._count.scenes) return { ok: false, reason: "empty" };
  const token = await pitchTokenFor(story.id);
  return { ok: true, url: `${siteUrl()}${pitchPath(token)}` };
}

export type ClaimResult =
  | { ok: true; storyId: string }
  | {
      ok: false;
      reason: "signed-out" | "own" | "taken" | "limit" | "failed";
    };

/**
 * Make a pitched story yours: it moves, whole, to the signed-in writer's
 * account (its photos are filed by story, so they stay put). Once only: the
 * move happens only while the story is still with whoever pitched it. One
 * that has been Live leaves its old address forwarding to the new one.
 */
export async function claimStory(token: string): Promise<ClaimResult> {
  const user = await getUser();
  if (!user) return { ok: false, reason: "signed-out" };
  const [pitch, profile] = await Promise.all([
    getPitch(token),
    prisma.profile.findUnique({
      where: { id: user.id },
      select: { username: true },
    }),
  ]);
  if (!profile) return { ok: false, reason: "failed" };
  if (!pitch) return { ok: false, reason: "taken" };
  const { story, username: from } = pitch;
  if (story.authorId === user.id) {
    // Theirs already: claimed a moment ago (a double tap, another tab), or
    // it's their own pitch.
    return pitch.claimed
      ? { ok: true, storyId: story.id }
      : { ok: false, reason: "own" };
  }
  if (pitch.claimed || !hasSomethingToRead(story.coverMediaId, story.scenes)) {
    return { ok: false, reason: "taken" };
  }
  if (canPitch(profile.username)) return { ok: false, reason: "own" };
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
      const moved = await prisma.$transaction(async (tx) => {
        const { count } = await tx.story.updateMany({
          // Still as it was read, or the old address below could be wrong.
          where: { id: story.id, authorId: story.authorId, slug: story.slug },
          data: { authorId: user.id, slug },
        });
        if (!count) return false;
        const { publishedAt } = await tx.story.findUniqueOrThrow({
          where: { id: story.id },
          select: { publishedAt: true },
        });
        // Only an address that was ever public needs to forward.
        if (publishedAt) {
          await tx.storyMove.create({
            data: { storyId: story.id, username: from, slug: story.slug },
          });
        }
        return true;
      });
      if (!moved) return { ok: false, reason: "taken" };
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
