import "server-only";
// integration: riff (a Riff piece isn't an original post)
import { originalPost } from "@/integrations/riff/config";
import { pitchPath } from "@/lib/pitch";
import { prisma } from "@/lib/prisma";
import { linkLabel } from "@/lib/reader-link";
import { storyPath } from "@/lib/story/link";
import { hasSomethingToRead, type SceneSettings } from "@/lib/story/types";

/** What a pitch page needs from a story's row, to open (see `pitchable`). */
export const PITCHABLE_SELECT = {
  coverMediaId: true,
  scenes: { select: { settings: true } },
} as const;

/**
 * Whether a story's pitch page opens: a cover and a real scene, as the page
 * and claiming require (`hasSomethingToRead`), so a link is never sent, or
 * View pitch offered, for a page that would be a 404.
 */
export function pitchable(story: {
  coverMediaId: string | null;
  scenes: { settings: unknown }[];
}): boolean {
  return hasSomethingToRead(
    story.coverMediaId,
    story.scenes.map((s) => ({ settings: s.settings as SceneSettings }))
  );
}

/*
 * Growth stories (DESIGN-SYSTEM.md → Growth stories): every story the
 * growth team is making for other writers, on one page they all share.
 * Server only; the page checks who's asking (`canPitch`).
 */

/** How far a pitch has got: the furthest thing that's happened. */
export type PitchStage = "to-send" | "sent" | "viewed" | "claimed";

export interface GrowthStory {
  id: string;
  title: string;
  /** Who it's for: the byline, until it's claimed; then as it was. */
  writer: string;
  /** The byline is still the name of whoever made it. */
  needsWriter: boolean;
  /** How many other pitches are for the same writer. */
  others: number;
  /** The piece it was made from, until it's claimed: its writer can change
   * it after that, even while the story is a private draft. */
  post: { url: string; label: string } | null;
  /** Who made it, and whether that's whoever is asking (only they edit). */
  maker: string;
  mine: boolean;
  stage: PitchStage;
  /** The day it was sent, "2026-12-25". */
  sentOn: string | null;
  /** When the writer first opened the link, first opened the story from it,
   * and claimed it (ISO). */
  openedAt: string | null;
  readAt: string | null;
  claimedAt: string | null;
  /** Published before anyone claimed it: its link is off. */
  linkOff: boolean;
  /** It has something to read, so there's a pitch to send. */
  ready: boolean;
  /** The pitch page, for whoever may see it. */
  pitchHref: string;
  /** Claimed and Live: the writer's own story. */
  liveHref: string | null;
}

/** Everyone's pitches, newest first. */
export async function listGrowthStories(
  userId: string
): Promise<GrowthStory[]> {
  const rows = await prisma.storyPitch.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      token: true,
      sentOn: true,
      openedAt: true,
      readAt: true,
      claimedAt: true,
      writer: true,
      title: true,
      pitchedById: true,
      pitchedBy: { select: { username: true, displayName: true } },
      story: {
        select: {
          id: true,
          title: true,
          byline: true,
          slug: true,
          status: true,
          sourceUrl: true,
          author: { select: { username: true } },
          ...PITCHABLE_SELECT,
        },
      },
    },
  });
  const stories = rows.map(({ story, pitchedBy, ...pitch }): GrowthStory => {
    const maker = pitchedBy?.displayName?.trim() || pitchedBy?.username || "";
    const claimed = pitch.claimedAt !== null;
    const live = story.status === "published";
    // Once claimed the draft is its writer's alone: only what was sent shows.
    const writer = (claimed && pitch.writer) || story.byline;
    const post = claimed ? null : originalPost(story.sourceUrl);
    return {
      id: story.id,
      title: (claimed && pitch.title) || story.title,
      writer,
      needsWriter: !claimed && writer.trim() === maker,
      others: 0,
      post: post ? { url: post, label: linkLabel(post).split("/")[0] } : null,
      maker,
      mine: !claimed && pitch.pitchedById === userId,
      stage: claimed
        ? "claimed"
        : pitch.readAt
          ? "viewed"
          : pitch.sentOn
            ? "sent"
            : "to-send",
      sentOn: pitch.sentOn?.toISOString().slice(0, 10) ?? null,
      openedAt: pitch.openedAt?.toISOString() ?? null,
      readAt: pitch.readAt?.toISOString() ?? null,
      claimedAt: pitch.claimedAt?.toISOString() ?? null,
      linkOff: !claimed && live,
      ready: pitchable(story),
      pitchHref: pitchPath(pitch.token),
      liveHref:
        claimed && live ? storyPath(story.author.username, story.slug) : null,
    };
  });
  // The same writer twice is how two people overlap.
  const key = (s: GrowthStory) => s.writer.trim().toLowerCase();
  const byWriter = new Map<string, number>();
  for (const s of stories) {
    if (!s.needsWriter) byWriter.set(key(s), (byWriter.get(key(s)) ?? 0) + 1);
  }
  return stories.map((s) => ({
    ...s,
    others: s.needsWriter ? 0 : (byWriter.get(key(s)) ?? 1) - 1,
  }));
}
