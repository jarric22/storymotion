"use server";

import type { Prisma } from "@prisma/client";
import { getUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getEditableStory } from "@/lib/story/db";
import { type SaveResult, storyDraftSchema } from "@/lib/story/draft";
import type { Story } from "@/lib/story/types";

const json = (value: object) => value as Prisma.InputJsonValue;

/** JSON with object keys sorted, so key order never reads as a change. */
function stable(value: unknown): string {
  return JSON.stringify(value, (_key, v) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(
          Object.keys(v as object)
            .sort()
            .map((k) => [k, (v as Record<string, unknown>)[k]])
        )
      : v
  );
}
/** Settings as stored (jsonb reorders keys) vs as sent: same content? */
const same = (a: unknown, b: unknown) => stable(a) === stable(b);

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/*
 * Auth: these actions use getUser() rather than requireUser(), deliberately.
 * requireUser() redirects to /login, which would navigate the editor away
 * mid-autosave and lose unsaved edits. Instead a signed-out call returns a
 * typed result (null / "signed-out") and the editor says so and keeps the
 * edits on screen. Ownership is still checked on every query.
 */

/**
 * The latest version of one of your stories, if it was saved since
 * `savedAt` (e.g. in another window); null when nothing changed. A cheap
 * timestamp check first, so an editor can ask every time it regains focus.
 */
export async function loadStoryIfChanged(
  storyId: string,
  savedAt: string
): Promise<{ story: Story; savedAt: string } | null> {
  if (!UUID.test(storyId)) return null;
  const user = await getUser();
  if (!user) return null;
  const current = await prisma.story.findFirst({
    where: { id: storyId, authorId: user.id },
    select: { updatedAt: true },
  });
  if (!current || current.updatedAt.toISOString() === savedAt) return null;
  const editable = await getEditableStory(user.id, storyId);
  return editable ? { story: editable.story, savedAt: editable.savedAt } : null;
}

/**
 * Save the editor's storyboard. Owner only. Refused as a conflict when the
 * story was saved since `savedAt` (another tab), so nothing is overwritten.
 * Only rows that changed are written.
 */
export async function saveStory(
  storyId: string,
  input: unknown,
  savedAt: string
): Promise<SaveResult> {
  if (!UUID.test(storyId)) return { ok: false, reason: "not-found" };
  const user = await getUser();
  if (!user) return { ok: false, reason: "signed-out" };

  const parsed = storyDraftSchema.safeParse(input);
  if (!parsed.success) return { ok: false, reason: "invalid" };
  const draft = parsed.data;

  const story = await prisma.story.findFirst({
    where: { id: storyId, authorId: user.id },
    include: {
      media: { select: { id: true, focalX: true, focalY: true } },
      scenes: { include: { beats: true } },
    },
  });
  if (!story) return { ok: false, reason: "not-found" };
  if (story.updatedAt.toISOString() !== savedAt) {
    return { ok: false, reason: "conflict" };
  }

  // Scenes may only show this story's photos.
  const mediaIds = new Set(story.media.map((m) => m.id));
  if (
    !mediaIds.has(draft.coverMediaId) ||
    draft.scenes.some((s) => !mediaIds.has(s.mediaId)) ||
    draft.focal.some((f) => !mediaIds.has(f.mediaId))
  ) {
    return { ok: false, reason: "invalid" };
  }

  // An id can't appear twice, or belong to another story.
  const sceneIds = draft.scenes.map((s) => s.id);
  const beatIds = draft.scenes.flatMap((s) => s.beats.map((b) => b.id));
  if (
    new Set(sceneIds).size !== sceneIds.length ||
    new Set(beatIds).size !== beatIds.length
  ) {
    return { ok: false, reason: "invalid" };
  }

  const oldScenes = new Map(story.scenes.map((s) => [s.id, s]));
  const oldBeats = new Map(
    story.scenes.flatMap((s) => s.beats.map((b) => [b.id, b] as const))
  );
  const now = new Date();

  let saved: boolean;
  try {
    saved = await prisma.$transaction(
      async (tx) => {
        // Claim the save: fails if another save landed since `savedAt`.
        const claimed = await tx.story.updateMany({
          where: { id: story.id, updatedAt: story.updatedAt },
          data: {
            title: draft.title || "Untitled",
            byline: draft.byline,
            mode: draft.mode,
            coverMediaId: draft.coverMediaId,
            settings: json(draft.settings),
            updatedAt: now,
          },
        });
        if (claimed.count === 0) return false;

        for (const [position, scene] of draft.scenes.entries()) {
          const old = oldScenes.get(scene.id);
          if (!old) {
            await tx.scene.create({
              data: {
                id: scene.id,
                storyId: story.id,
                position,
                mediaId: scene.mediaId,
                settings: json(scene.settings),
              },
            });
          } else if (
            old.position !== position ||
            old.mediaId !== scene.mediaId ||
            !same(old.settings, scene.settings)
          ) {
            await tx.scene.update({
              where: { id: scene.id },
              data: {
                position,
                mediaId: scene.mediaId,
                settings: json(scene.settings),
              },
            });
          }
        }

        for (const scene of draft.scenes) {
          for (const [position, beat] of scene.beats.entries()) {
            const old = oldBeats.get(beat.id);
            const data = {
              sceneId: scene.id,
              position,
              text: beat.text,
              settings: json(beat.settings),
            };
            if (!old) {
              await tx.beat.create({ data: { id: beat.id, ...data } });
            } else if (
              old.sceneId !== scene.id ||
              old.position !== position ||
              old.text !== beat.text ||
              !same(old.settings, beat.settings)
            ) {
              await tx.beat.update({ where: { id: beat.id }, data });
            }
          }
        }

        // Last, so beats moved out of a removed scene aren't deleted with it.
        await tx.beat.deleteMany({
          where: { scene: { storyId: story.id }, id: { notIn: beatIds } },
        });
        await tx.scene.deleteMany({
          where: { storyId: story.id, id: { notIn: sceneIds } },
        });

        const oldFocal = new Map(story.media.map((m) => [m.id, m]));
        for (const f of draft.focal) {
          const old = oldFocal.get(f.mediaId);
          if (old && (old.focalX !== f.x || old.focalY !== f.y)) {
            await tx.media.update({
              where: { id: f.mediaId },
              data: { focalX: f.x, focalY: f.y },
            });
          }
        }
        return true;
      },
      { timeout: 20_000 }
    );
  } catch {
    // e.g. a new scene or beat id that already exists in another story.
    return { ok: false, reason: "invalid" };
  }

  return saved
    ? { ok: true, savedAt: now.toISOString() }
    : { ok: false, reason: "conflict" };
}
