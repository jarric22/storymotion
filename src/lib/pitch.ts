import "server-only";
import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { storyInclude, toStory } from "@/lib/story/story-rows";
import type { Story } from "@/lib/story/types";

/*
 * Pitch links (DESIGN-SYSTEM.md → Pitch page): Antenna's founder makes a
 * story from a writer's piece and sends them antenna.page/p/<token>. It
 * shows the story and its video, draft or Live, to whoever has the link,
 * and lets them make it theirs. Server only.
 */

/** Who can pitch, by username (usernames never change, and are unique). */
const PITCHERS = ["jarric"];

export function canPitch(username: string): boolean {
  return PITCHERS.includes(username);
}

/** The author check for a query: a story still with whoever pitched it. */
export const stillPitched = { username: { in: PITCHERS } };

/** 128 random bits: a link nobody can guess. */
const TOKEN = /^[A-Za-z0-9_-]{22}$/;

export function pitchPath(token: string): string {
  return `/p/${token}`;
}

/** A pitchable story's token, made the first time it's asked for. The
 * caller checks whose story it is. */
export async function pitchTokenFor(storyId: string): Promise<string> {
  const pitch = await prisma.storyPitch.upsert({
    where: { storyId },
    create: { storyId, token: randomBytes(16).toString("base64url") },
    update: {},
    select: { token: true },
  });
  return pitch.token;
}

export interface Pitch {
  story: Story;
  /** The writer whose story it is now. */
  username: string;
  /** A writer has made it theirs: the link no longer opens a draft, and
   * nobody else can claim it. */
  claimed: boolean;
}

/** The story behind a pitch link, or null. Never kept between requests:
 * claiming changes who may see it. */
export async function getPitch(token: string): Promise<Pitch | null> {
  if (!TOKEN.test(token)) return null;
  const pitch = await prisma.storyPitch.findUnique({
    where: { token },
    select: {
      story: {
        include: {
          ...storyInclude,
          author: { select: { ...storyInclude.author.select, username: true } },
        },
      },
    },
  });
  if (!pitch) return null;
  const { username } = pitch.story.author;
  const claimed = !canPitch(username);
  const story = toStory(pitch.story);
  // Until it's claimed, the end card never sends the writer to the
  // founder's own page: only to their original post, and only once it's
  // Live (a draft's link works for nobody but its owner: `/go/[storyId]`).
  if (!claimed && !(story.status === "published" && story.readerLink?.post)) {
    story.readerLink = undefined;
  }
  return { story, username, claimed };
}
