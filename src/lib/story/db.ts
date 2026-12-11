import { prisma } from "@/lib/prisma";
import { storyInclude, toStory } from "./story-rows";
import type { Story } from "./types";

/**
 * Stories in the database, as the `Story` shape the readers use.
 * Server only: Prisma bypasses row-level security, so callers check
 * ownership themselves (see `canRead`).
 */

/**
 * The whole story at storymotion.com/<username>/<slug>, or null.
 * Check `canRead` before showing it.
 */
export async function getStoryByLink(
  username: string,
  slug: string
): Promise<Story | null> {
  const row = await prisma.story.findFirst({
    where: { slug, author: { username } },
    include: storyInclude,
  });
  return row ? toStory(row) : null;
}

/** A story for its owner's editor, with when it was last saved, or null. */
export async function getEditableStory(
  userId: string,
  storyId: string
): Promise<{ story: Story; savedAt: string; username: string } | null> {
  const row = await prisma.story.findFirst({
    where: { id: storyId, authorId: userId },
    include: { ...storyInclude, author: { select: { username: true } } },
  });
  if (!row) return null;
  return {
    story: toStory(row),
    savedAt: row.updatedAt.toISOString(),
    username: row.author.username,
  };
}

/** One of a writer's own stories by slug, or null. */
export async function getOwnStory(
  userId: string,
  slug: string
): Promise<Story | null> {
  const row = await prisma.story.findUnique({
    where: { authorId_slug: { authorId: userId, slug } },
    include: storyInclude,
  });
  return row ? toStory(row) : null;
}

/** A story's public link path: /<username>/<slug>. */
export function storyPath(username: string, slug: string): string {
  return `/${username}/${slug}`;
}

/** Published stories are open to anyone; drafts only to their owner. */
export function canRead(story: Story, userId: string | undefined): boolean {
  return story.status === "published" || story.authorId === userId;
}

export interface StorySummary {
  id: string;
  title: string;
  byline: string;
  slug: string;
  mode: Story["mode"];
  status: Story["status"];
  updatedAt: Date;
  /** The title page's photo, where it's cropped. Null for a story with no
   * photo yet. */
  cover: { storagePath: string; focalX: number; focalY: number } | null;
  /** Pages in the sequence that are scenes (not sections or songs). */
  sceneCount: number;
  /** Whether it has a song page. */
  scored: boolean;
}

/** A writer's stories for the dashboard, most recently changed first:
 * enough for each card (its cover, counts, whether it's scored). */
export async function listStoriesByOwner(
  userId: string
): Promise<StorySummary[]> {
  const rows = await prisma.story.findMany({
    where: { authorId: userId },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      title: true,
      byline: true,
      slug: true,
      mode: true,
      status: true,
      updatedAt: true,
      coverMediaId: true,
      media: {
        select: { id: true, storagePath: true, focalX: true, focalY: true },
      },
      scenes: { select: { settings: true } },
    },
  });
  return rows.map(({ coverMediaId, media, scenes, ...story }) => {
    const cover = media.find((m) => m.id === coverMediaId) ?? null;
    const kinds = scenes.map(
      (s) => (s.settings as { kind?: string } | null)?.kind ?? "scene"
    );
    return {
      ...story,
      cover: cover && {
        storagePath: cover.storagePath,
        focalX: cover.focalX,
        focalY: cover.focalY,
      },
      sceneCount: kinds.filter((k) => k === "scene").length,
      scored: kinds.includes("song"),
    };
  });
}
