"use server";

import { revalidatePath } from "next/cache";
import { getSignedIn } from "@/lib/auth";
import { PITCHABLE_SELECT, pitchable } from "@/lib/growth";
import { pitchesFull } from "@/lib/limits-server";
import { canPitch, newToken, pitchPath } from "@/lib/pitch";
import { prisma } from "@/lib/prisma";
import { siteUrl } from "@/lib/site";

/*
 * Growth stories' actions, for the growth team only (`canPitch`). Anyone on
 * the team can send a pitch and say when it was sent; only whoever made a
 * story moves it in or out.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The signed-in team member's id, or null. */
async function teamMember(): Promise<string | null> {
  const user = await getSignedIn();
  if (!user) return null;
  const profile = await prisma.profile.findUnique({
    where: { id: user.id },
    select: { username: true, createdAt: true },
  });
  return profile && canPitch(profile) ? user.id : null;
}

/** "2026-12-25" as a date, or null when it isn't a day, or is well ahead
 * (a day's grace: it may be tomorrow already where they are). */
function readDay(day: unknown): Date | null {
  if (typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const date = new Date(`${day}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return null;
  if (date.toISOString().slice(0, 10) !== day) return null;
  return date.getTime() > Date.now() + 86_400_000 ? null : date;
}

export type PitchLinkResult =
  { ok: true; url: string } | { ok: false; reason: "not-found" | "empty" };

/**
 * A pitch's link, to send. The first time marks it sent, on the day it is
 * where they are (`today`); `setPitchSent` corrects it.
 */
export async function sendPitchLink(
  storyId: string,
  today: string
): Promise<PitchLinkResult> {
  if (!(await teamMember()) || !UUID.test(storyId)) {
    return { ok: false, reason: "not-found" };
  }
  const pitch = await prisma.storyPitch.findFirst({
    where: { storyId, claimedAt: null, story: { status: "draft" } },
    select: {
      token: true,
      story: { select: PITCHABLE_SELECT },
    },
  });
  if (!pitch) return { ok: false, reason: "not-found" };
  if (!pitchable(pitch.story)) return { ok: false, reason: "empty" };
  const sentOn = readDay(today);
  if (sentOn) {
    await prisma.storyPitch.updateMany({
      where: { storyId, sentOn: null },
      data: { sentOn },
    });
    revalidatePath("/stories/growth");
  }
  return { ok: true, url: `${siteUrl()}${pitchPath(pitch.token)}` };
}

/** The day a pitch was sent, or null for not sent yet. */
export async function setPitchSent(
  storyId: string,
  day: string | null
): Promise<{ ok: boolean }> {
  const sentOn = day === null ? null : readDay(day);
  if (day !== null && !sentOn) return { ok: false };
  if (!(await teamMember()) || !UUID.test(storyId)) return { ok: false };
  // Once claimed, its history stays as it was.
  const { count } = await prisma.storyPitch.updateMany({
    where: { storyId, claimedAt: null },
    data: { sentOn },
  });
  revalidatePath("/stories/growth");
  return { ok: count > 0 };
}

/** One of your own drafts, from Your stories into Growth stories. */
export async function moveToGrowth(
  storyId: string
): Promise<{ ok: boolean; reason?: "limit" }> {
  const userId = await teamMember();
  if (!userId || !UUID.test(storyId)) return { ok: false };
  const story = await prisma.story.findFirst({
    where: { id: storyId, authorId: userId, status: "draft" },
    select: { id: true },
  });
  if (!story) return { ok: false };
  // Into Growth stories, as starting one there: within the pitch limit.
  if (await pitchesFull(userId)) return { ok: false, reason: "limit" };
  await prisma.storyPitch.upsert({
    where: { storyId: story.id },
    create: { storyId: story.id, token: newToken(), pitchedById: userId },
    update: {},
  });
  revalidatePath("/stories");
  revalidatePath("/stories/growth");
  return { ok: true };
}

/** Back to your own stories: its pitch link, and what it tracked, go. */
export async function moveToYours(storyId: string): Promise<{ ok: boolean }> {
  const userId = await teamMember();
  if (!userId || !UUID.test(storyId)) return { ok: false };
  const { count } = await prisma.storyPitch.deleteMany({
    where: { storyId, claimedAt: null, story: { authorId: userId } },
  });
  revalidatePath("/stories");
  revalidatePath("/stories/growth");
  return { ok: count > 0 };
}
