import { z } from "zod";
import type { Story } from "./types";

/**
 * What the editor sends on every save: the parts of a `Story` a writer can
 * change. Validated on the server before anything reaches the database.
 * Mirrors the settings types in ./types.ts.
 */

const textPosition = z.object({
  phone: z.enum(["bottom", "center", "top"]),
  desktop: z.enum(["left", "center", "right"]),
});

const scoring = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("silent") }),
  z.object({
    kind: z.literal("song"),
    title: z.string().max(300),
    artist: z.string().max(300),
    spotifyUrl: z.url().max(500).optional(),
    appleMusicUrl: z.url().max(500).optional(),
    artworkPath: z.string().max(500).optional(),
  }),
]);

const storySettings = z.object({
  pace: z.enum(["typer", "fade"]),
  beatFont: z.enum([
    "plex-sans",
    "newsreader",
    "cormorant",
    "fraunces",
    "courier",
    "anton",
    "caveat",
  ]),
  scoring,
  textPosition,
  textAlign: z.enum(["left", "center", "right"]),
});

const sceneSettings = z.object({
  transition: z.enum(["dissolve", "dip-to-black"]).optional(),
  scrimAdjust: z.number().min(0).max(1).optional(),
  pace: z.enum(["typer", "fade"]).optional(),
  textPosition: textPosition.partial().optional(),
  scroll: z
    .object({ phoneImage: z.enum(["full", "half"]).optional() })
    .optional(),
});

const beatSettings = z.object({
  style: z.literal("heading").optional(),
  holdMs: z.number().int().min(0).max(60_000).optional(),
});

export const storyDraftSchema = z.object({
  title: z.string().trim().min(1).max(200),
  byline: z.string().trim().max(200),
  mode: z.enum(["slide", "scroll"]),
  coverMediaId: z.uuid(),
  settings: storySettings,
  scenes: z
    .array(
      z.object({
        id: z.uuid(),
        mediaId: z.uuid(),
        settings: sceneSettings,
        beats: z
          .array(
            z.object({
              id: z.uuid(),
              text: z.string().max(5000),
              settings: beatSettings,
            })
          )
          .max(200),
      })
    )
    .min(1)
    .max(500),
  focal: z
    .array(
      z.object({
        mediaId: z.uuid(),
        x: z.number().min(0).max(1),
        y: z.number().min(0).max(1),
      })
    )
    .max(500),
});

export type StoryDraft = z.infer<typeof storyDraftSchema>;

/** The editable parts of a story, as the editor saves them. */
export function draftFromStory(story: Story): StoryDraft {
  return {
    title: story.title,
    byline: story.byline,
    mode: story.mode,
    coverMediaId: story.coverMediaId,
    settings: story.settings,
    scenes: story.scenes,
    focal: story.media.map((m) => ({ mediaId: m.id, ...m.focal })),
  };
}

/** The story with a draft's changes applied, for previews and the reader link. */
export function storyWithDraft(story: Story, draft: StoryDraft): Story {
  const focal = new Map(draft.focal.map((f) => [f.mediaId, f]));
  return {
    ...story,
    title: draft.title,
    byline: draft.byline,
    mode: draft.mode,
    coverMediaId: draft.coverMediaId,
    settings: draft.settings,
    scenes: draft.scenes,
    media: story.media.map((m) => {
      const f = focal.get(m.id);
      return f ? { ...m, focal: { x: f.x, y: f.y } } : m;
    }),
  };
}

export type SaveResult =
  | { ok: true; savedAt: string }
  | { ok: false; reason: "conflict" | "invalid" | "not-found" };
