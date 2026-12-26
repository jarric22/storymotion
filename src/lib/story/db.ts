import { unstable_cache, updateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { storyInclude, toStory } from "./story-rows";
import type { Story } from "./types";

/**
 * Stories in the database, as the `Story` shape the readers use.
 * Server only: Prisma bypasses row-level security, so callers check
 * ownership themselves (see `canRead`).
 */

/**
 * The whole story at antenna.page/<username>/<slug>, or null.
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

/** A story link's cache tag: what's kept for /<username>/<slug>. */
function storyTag(username: string, slug: string): string {
  return `story:${username}/${slug}`;
}

/** Cached stories never outlive the code that made them: a new deployment
 * starts afresh, so a change to the `Story` shape can't meet an old copy. */
const DEPLOYMENT =
  process.env.VERCEL_DEPLOYMENT_ID ??
  process.env.VERCEL_GIT_COMMIT_SHA ??
  "dev";

/**
 * `getStoryByLink`, kept between requests (drafts too, and a link with no
 * story as null), so a story read by many people is loaded once. Every
 * change to a story refreshes its link straight away
 * (`refreshStoryLinks`); an hour is only the backstop. Check `canRead`
 * before showing it, as ever.
 */
export function getStoryByLinkCached(
  username: string,
  slug: string
): Promise<Story | null> {
  return unstable_cache(
    () => getStoryByLink(username, slug),
    ["story-by-link", DEPLOYMENT, username, slug],
    { tags: [storyTag(username, slug)], revalidate: 3600 }
  )();
}

/**
 * Where a story that used to be at this link is now, or null: a writer made
 * a pitched story theirs (`claimStory`), so it moved to their own address.
 * Ask only when nothing is at the link. Kept like the story's own link, and
 * forgotten with it (`refreshStoryLinks`).
 */
export function getMovedLink(
  username: string,
  slug: string
): Promise<{ username: string; slug: string } | null> {
  return unstable_cache(
    async () => {
      const move = await prisma.storyMove.findUnique({
        where: { username_slug: { username, slug } },
        select: {
          story: {
            select: { slug: true, author: { select: { username: true } } },
          },
        },
      });
      return move
        ? { username: move.story.author.username, slug: move.story.slug }
        : null;
    },
    ["story-moved", DEPLOYMENT, username, slug],
    { tags: [storyTag(username, slug)], revalidate: 3600 }
  )();
}

/**
 * After a story changes (saved, published, unpublished, renamed, created
 * or deleted), forget what's kept for its links, so the next reader sees
 * the change. Server actions only. Pass every link it had and has.
 */
export function refreshStoryLinks(username: string, ...slugs: string[]) {
  for (const slug of new Set(slugs)) updateTag(storyTag(username, slug));
}

/** A story for its owner's editor, with when it was last saved, or null. */
export async function getEditableStory(
  userId: string,
  storyId: string
): Promise<{ story: Story; savedAt: string; username: string } | null> {
  const row = await prisma.story.findFirst({
    where: { id: storyId, authorId: userId },
    include: {
      ...storyInclude,
      author: {
        select: { username: true, ...storyInclude.author.select },
      },
    },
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
  /** It has a scene: something to read (a draft's Preview needs one). */
  hasScenes: boolean;
}

/** A writer's stories for Your stories, most recently changed first:
 * enough for each card (its cover). */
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
      // The first scene: its photo stands in for a cover not saved yet, as
      // the reader does (`toStory`).
      scenes: {
        orderBy: { position: "asc" },
        take: 1,
        select: { mediaId: true },
      },
    },
  });
  // Then only each card's cover photo, not every photo of every story.
  const coverIds = rows.flatMap((r) => {
    const id = r.coverMediaId ?? r.scenes[0]?.mediaId;
    return id ? [id] : [];
  });
  const covers = new Map(
    (coverIds.length
      ? await prisma.media.findMany({
          where: { id: { in: coverIds }, story: { authorId: userId } },
          select: { id: true, storagePath: true, focalX: true, focalY: true },
        })
      : []
    ).map(({ id, ...cover }) => [id, cover])
  );
  return rows.map(({ coverMediaId, scenes, ...story }) => ({
    ...story,
    hasScenes: scenes.length > 0,
    cover: covers.get(coverMediaId ?? scenes[0]?.mediaId ?? "") ?? null,
  }));
}
