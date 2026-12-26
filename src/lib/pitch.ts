import "server-only";
import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { storyInclude, toStory } from "@/lib/story/story-rows";
import type { ReaderLink } from "@/lib/reader-link";
import type { Story } from "@/lib/story/types";

/*
 * Pitch links (DESIGN-SYSTEM.md → Pitch page): Antenna's founder makes a
 * story from a writer's piece and sends them antenna.page/p/<token>. It
 * shows the draft and its video to whoever has the link, and lets them make
 * it theirs. Drafts only: a piece isn't public before its writer says yes,
 * and claiming never changes an address readers have. Server only.
 */

/** The growth team: who can pitch, and share Growth stories, by username,
 * with the day they joined the team (after they made their account). Add a
 * teammate here. A deleted account's username can be taken by someone else:
 * an account made after that day isn't theirs. */
const PITCHERS = new Map([["jarric", "2026-12-26"]]);

export function canPitch(profile: {
  username: string;
  createdAt: Date;
}): boolean {
  const joined = PITCHERS.get(profile.username);
  return joined !== undefined && profile.createdAt < new Date(joined);
}

/** 128 random bits: a link nobody can guess. */
export const TOKEN = /^[A-Za-z0-9_-]{22}$/;

export function pitchPath(token: string): string {
  return `/p/${token}`;
}

export const newToken = () => randomBytes(16).toString("base64url");

export interface Pitch {
  story: Story;
  /** The writer whose story it is now. */
  username: string;
  /** A writer has made it theirs: the link no longer opens a draft, and
   * nobody else can claim it. */
  claimed: boolean;
  /** Until it's claimed, where the writer's readers will be sent: its
   * original post (a Substack import's), for the pitch page's video to name
   * on its closing page. Never the founder's own page or publication. */
  ending?: ReaderLink;
}

/** The story behind a pitch link, or null (also while it's Live and nobody
 * has claimed it: links are for drafts). Never kept between requests:
 * claiming changes who may see it. */
export async function getPitch(token: string): Promise<Pitch | null> {
  if (!TOKEN.test(token)) return null;
  const pitch = await prisma.storyPitch.findUnique({
    where: { token },
    select: {
      claimedAt: true,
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
  const claimed = pitch.claimedAt !== null;
  const story = toStory(pitch.story);
  if (!claimed) {
    if (story.status !== "draft") return null;
    // The end card's link would be the founder's own page, and a draft's
    // works for nobody but its owner (`/go/[storyId]`).
    const post = story.readerLink?.post ? story.readerLink : undefined;
    story.readerLink = undefined;
    if (post) {
      return {
        story,
        username,
        claimed,
        ending: { ...post, name: undefined, logo: undefined },
      };
    }
  }
  return { story, username, claimed };
}
