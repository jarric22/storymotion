import type { Prisma } from "@prisma/client";
import type {
  BeatSettings,
  Media,
  SceneSettings,
  Story,
  StorySettings,
} from "./types";

/**
 * Database rows ↔ the `Story` shape the readers and editor use. Kept free of
 * app-only imports so scripts (export / import) can use it under plain Node.
 */

export const storyInclude = {
  media: { orderBy: { createdAt: "asc" } },
  scenes: {
    orderBy: { position: "asc" },
    include: { beats: { orderBy: { position: "asc" } } },
  },
} satisfies Prisma.StoryInclude;

export type StoryRow = Prisma.StoryGetPayload<{ include: typeof storyInclude }>;

export function toStory(row: StoryRow): Story {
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
