import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type {
  BeatSettings,
  Media,
  SceneSettings,
  Story,
  StorySettings,
} from "./types";

/**
 * Stories in the database, as the `Story` shape the readers use.
 * Server only: Prisma bypasses row-level security, so callers check
 * ownership themselves (see `canRead`).
 */

const storyInclude = {
  media: { orderBy: { createdAt: "asc" } },
  scenes: {
    orderBy: { position: "asc" },
    include: { beats: { orderBy: { position: "asc" } } },
  },
} satisfies Prisma.StoryInclude;

type StoryRow = Prisma.StoryGetPayload<{ include: typeof storyInclude }>;

function toStory(row: StoryRow): Story {
  const media: Media[] = row.media.map((m) => ({
    id: m.id,
    kind: m.kind,
    storagePath: m.storagePath,
    width: m.width,
    height: m.height,
    alt: m.alt,
    caption: m.caption ?? undefined,
    focal: { x: m.focalX, y: m.focalY },
    luminance: m.luminance ?? undefined,
    sourceUrl: m.sourceUrl ?? undefined,
  }));
  return {
    id: row.id,
    authorId: row.authorId,
    title: row.title,
    byline: row.byline,
    slug: row.slug,
    status: row.status,
    mode: row.mode,
    coverMediaId: row.coverMediaId ?? row.scenes[0]?.mediaId ?? "",
    sourceUrl: row.sourceUrl ?? undefined,
    publishedAt: row.publishedAt?.toISOString() ?? null,
    settings: row.settings as unknown as StorySettings,
    scenes: row.scenes.map((scene) => ({
      id: scene.id,
      mediaId: scene.mediaId,
      settings: scene.settings as unknown as SceneSettings,
      beats: scene.beats.map((beat) => ({
        id: beat.id,
        text: beat.text,
        settings: beat.settings as unknown as BeatSettings,
      })),
    })),
    media,
  };
}

/** The whole story for a reader link, or null. Check `canRead` before showing it. */
export async function getStoryBySlug(slug: string): Promise<Story | null> {
  const row = await prisma.story.findUnique({
    where: { slug },
    include: storyInclude,
  });
  return row ? toStory(row) : null;
}

/** Published stories are open to anyone; drafts only to their owner. */
export function canRead(story: Story, userId: string | undefined): boolean {
  return story.status === "published" || story.authorId === userId;
}

export interface StorySummary {
  id: string;
  title: string;
  slug: string;
  mode: Story["mode"];
  status: Story["status"];
  updatedAt: Date;
}

/** A writer's stories for the dashboard, most recently changed first. */
export function listStoriesByOwner(userId: string): Promise<StorySummary[]> {
  return prisma.story.findMany({
    where: { authorId: userId },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      title: true,
      slug: true,
      mode: true,
      status: true,
      updatedAt: true,
    },
  });
}
