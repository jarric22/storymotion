import { z } from "zod";
import {
  BEAT_FONT_IDS,
  type BeatFont,
  type Story,
  withSongPhotos,
} from "./types";

/**
 * What the editor sends on every save: the parts of a `Story` a writer can
 * change. Validated on the server before anything reaches the database.
 * Mirrors the settings types in ./types.ts.
 */

const vertical = z.enum(["top", "center", "bottom"]);
const horizontal = z.enum(["left", "center", "right"]);

/** One cell of the 3 × 3 text position grid. */
const placement = z.object({ v: vertical, h: horizontal });

const textPosition = z.object({ phone: placement, desktop: placement });

/** A secure link on one host: the song buttons only open the music apps. */
const linkOn = (host: string) =>
  z
    .url({
      protocol: /^https$/,
      hostname: new RegExp(`^${host.replaceAll(".", "\\.")}$`),
    })
    .max(500);

const song = z.object({
  title: z.string().max(300),
  artist: z.string().max(300),
  spotifyUrl: linkOn("open.spotify.com").optional(),
  appleMusicUrl: linkOn("music.apple.com").optional(),
  // Which paths are allowed is checked on save (this story's own art).
  artworkPath: z.string().max(500).optional(),
});

const storySettings = z.object({
  pace: z.enum(["typer", "fade"]),
  autoPlay: z.boolean().optional(),
  beatFont: z.enum(BEAT_FONT_IDS as [BeatFont, ...BeatFont[]]),
  textPosition,
  cover: z
    .object({
      textPosition: z
        .object({ phone: vertical, desktop: horizontal })
        .partial()
        .optional(),
    })
    .optional(),
});

const sceneSettings = z.object({
  scrim: z.number().min(0).max(1).optional(),
  pace: z.enum(["typer", "fade"]).optional(),
  breather: z.enum(["short", "medium", "long"]).optional(),
  kind: z.enum(["section", "song"]).optional(),
  section: z
    .object({
      label: z.string().max(100).optional(),
      title: z.string().max(300),
    })
    .optional(),
  titlePosition: z
    .object({ phone: vertical, desktop: horizontal })
    .partial()
    .optional(),
  song: song.optional(),
  textPosition: textPosition.partial().optional(),
});

const beatSettings = z.object({
  style: z.literal("heading").optional(),
  holdMs: z.number().int().min(0).max(60_000).optional(),
});

export const storyDraftSchema = z.object({
  // May be blank while the writer retypes it; the save stores "Untitled".
  title: z.string().trim().max(200),
  byline: z.string().trim().max(200),
  mode: z.enum(["slide", "scroll"]),
  // None while a draft has no photos yet (its first scene's sets it).
  coverMediaId: z.uuid().nullable(),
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
    // A draft may have none yet (Write it here, or every scene removed);
    // Publish needs one.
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
    // As a save would store it: song pages on the photo before them.
    scenes: withSongPhotos(draft.scenes, draft.coverMediaId),
    media: story.media.map((m) => {
      const f = focal.get(m.id);
      return f ? { ...m, focal: { x: f.x, y: f.y } } : m;
    }),
  };
}

export type SaveResult =
  | { ok: true; savedAt: string }
  | {
      ok: false;
      reason: "conflict" | "invalid" | "not-found" | "signed-out";
    };
