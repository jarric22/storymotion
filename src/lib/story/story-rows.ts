import type { Prisma } from "@prisma/client";
// `.ts`: the export script loads this file under plain Node, which needs
// the extension for a value import (`beatFontOf`).
import {
  type BeatSettings,
  beatFontOf,
  type Media,
  type SceneSettings,
  type Story,
  type StorySettings,
} from "./types.ts";
// integration: riff (a Riff piece isn't a post to send readers to)
import { originalPost } from "../../integrations/riff/config.ts";
import { toEndLink } from "../reader-link.ts";

/** A story's stored settings, with a font that's no longer offered read as
 * today's nearest (`beatFontOf`). */
function storySettingsOf(json: Prisma.JsonValue): StorySettings {
  const settings = json as unknown as StorySettings;
  return { ...settings, beatFont: beatFontOf(settings?.beatFont) };
}

/**
 * Database rows ↔ the `Story` shape the readers and editor use. Kept free of
 * app-only imports so scripts (export / import) can use it under plain Node.
 */

export const storyInclude = {
  author: {
    select: { linkUrl: true, linkKind: true, linkName: true, linkLogo: true },
  },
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
    coverMediaId: row.coverMediaId ?? row.scenes[0]?.mediaId ?? null,
    sourceUrl: row.sourceUrl ?? undefined,
    readerLink: toEndLink(originalPost(row.sourceUrl), row.author),
    publishedAt: row.publishedAt?.toISOString() ?? null,
    settings: storySettingsOf(row.settings),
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
