"use server";

import { randomUUID } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { getSignedIn } from "@/lib/auth";
import {
  prepareArtwork,
  preparePhoto,
  removeFile,
  removeOldArtwork,
  storeJpeg,
  storyFolder,
} from "@/lib/media/store";
import {
  appleMusicSearchUrl,
  isSearchLink,
  splitSpotifyTitle,
} from "@/lib/music/links";
import {
  type AppleChoice,
  findAppleSong,
  resolveSong,
} from "@/lib/music/resolve";
import { MAX_PHOTOS_PER_STORY } from "@/lib/limits";
import { prisma } from "@/lib/prisma";
import { fetchRemote } from "@/lib/import/remote";
// integration: riff (a story from a Riff piece keeps its piece's link)
import { originalPost } from "@/integrations/riff/config";
import { type ReaderLink, readPostAddress, toEndLink } from "@/lib/reader-link";
import { getEditableStory, refreshStoryLinks } from "@/lib/story/db";
import { storyPath } from "@/lib/story/link";
import { firstFree, isValidSlug, slugFrom } from "@/lib/story/slug";
import { takenSlugs } from "@/lib/story/slug-server";
import { type SaveResult, storyDraftSchema } from "@/lib/story/draft";
import {
  hasSomethingToRead,
  type Media,
  type SceneSettings,
  type Song,
  type Story,
  withSongPhotos,
} from "@/lib/story/types";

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
 * Auth: these actions use getSignedIn() rather than requireUser(), deliberately.
 * requireUser() redirects to /login, which would navigate the editor away
 * mid-autosave and lose unsaved edits. Instead a signed-out call returns a
 * typed result (null / "signed-out") and the editor says so and keeps the
 * edits on screen. Ownership is still checked on every query.
 */

/** Cover art copied in by findSong: exactly this story's soundtrack files. */
function soundtrackPath(storyId: string): RegExp {
  const folder = storyFolder(storyId).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`^${folder}/soundtrack-[0-9a-f-]{36}\\.jpg$`);
}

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
  const user = await getSignedIn();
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
  const user = await getSignedIn();
  if (!user) return { ok: false, reason: "signed-out" };

  const parsed = storyDraftSchema.safeParse(input);
  if (!parsed.success) return { ok: false, reason: "invalid" };
  // Song pages always sit on the photo before them.
  const draft = {
    ...parsed.data,
    scenes: withSongPhotos(parsed.data.scenes, parsed.data.coverMediaId),
  };

  const story = await prisma.story.findFirst({
    where: { id: storyId, authorId: user.id },
    include: {
      media: { select: { id: true, focalX: true, focalY: true } },
      scenes: { include: { beats: true } },
      author: { select: { username: true } },
    },
  });
  if (!story) return { ok: false, reason: "not-found" };
  if (story.updatedAt.toISOString() !== savedAt) {
    return { ok: false, reason: "conflict" };
  }

  // A Live story keeps something to read: a cover and a scene (only a
  // draft may be empty, while it's written). Checked again as the save is
  // claimed, in case it went Live meanwhile.
  const readable = hasSomethingToRead(draft.coverMediaId, draft.scenes);
  if (story.status === "published" && !readable) {
    return { ok: false, reason: "invalid" };
  }

  // Scenes may only show this story's photos.
  const mediaIds = new Set(story.media.map((m) => m.id));
  if (
    // No cover only while a draft has no photos yet; one it has is its own.
    (draft.coverMediaId !== null && !mediaIds.has(draft.coverMediaId)) ||
    draft.scenes.some((s) => !mediaIds.has(s.mediaId))
  ) {
    return { ok: false, reason: "invalid" };
  }
  // Cover art is this story's own (stored by Find song), or art it already
  // had (e.g. seed files): never another story's file.
  const savedArt = new Set(
    story.scenes.flatMap((s) => {
      const path = (s.settings as SceneSettings).song?.artworkPath;
      return path ? [path] : [];
    })
  );
  if (
    draft.scenes.some((s) => {
      const path = s.settings.song?.artworkPath;
      return (
        path !== undefined &&
        !savedArt.has(path) &&
        !soundtrackPath(storyId).test(path)
      );
    })
  ) {
    return { ok: false, reason: "invalid" };
  }

  // A focal point for a photo deleted meanwhile is simply dropped.
  const focal = draft.focal.filter((f) => mediaIds.has(f.mediaId));

  // An id can't appear twice, or belong to another story.
  const sceneIds = draft.scenes.map((s) => s.id);
  const beatIds = draft.scenes.flatMap((s) => s.beats.map((b) => b.id));
  if (
    new Set(sceneIds).size !== sceneIds.length ||
    new Set(beatIds).size !== beatIds.length
  ) {
    return { ok: false, reason: "invalid" };
  }

  // Never published: the link follows the title (it locks at the first
  // publish, so a shared link never breaks).
  const title = draft.title || "Untitled";
  let slug: string | undefined;
  if (!story.publishedAt && title !== story.title) {
    const base = slugFrom(title);
    slug = firstFree(base, await takenSlugs(user.id, base, story.id));
    if (slug === story.slug) slug = undefined;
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
          // Publishing keeps `updatedAt`, so a save begun on a draft could
          // land after it went Live: one with nothing to read only claims a
          // draft.
          where: {
            id: story.id,
            updatedAt: story.updatedAt,
            ...(readable ? {} : { status: "draft" as const }),
          },
          data: {
            title,
            byline: draft.byline,
            mode: draft.mode,
            coverMediaId: draft.coverMediaId,
            settings: json(draft.settings),
            updatedAt: now,
          },
        });
        if (claimed.count === 0) return false;

        // New rows in one query each (scenes first: beats may move into
        // them); changed rows one by one, as each has its own values.
        const newScenes: Prisma.SceneCreateManyInput[] = [];
        for (const [position, scene] of draft.scenes.entries()) {
          const old = oldScenes.get(scene.id);
          if (!old) {
            newScenes.push({
              id: scene.id,
              storyId: story.id,
              position,
              mediaId: scene.mediaId,
              settings: json(scene.settings),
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
        if (newScenes.length) await tx.scene.createMany({ data: newScenes });

        const newBeats: Prisma.BeatCreateManyInput[] = [];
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
              newBeats.push({ id: beat.id, ...data });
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
        if (newBeats.length) await tx.beat.createMany({ data: newBeats });

        // What this save removes, from what it read (the claim above means
        // nothing else has saved since); most saves remove nothing. Beats
        // last-but-one, so beats moved out of a removed scene are kept.
        const keptBeats = new Set(beatIds);
        const removedBeats = [...oldBeats.keys()].filter(
          (id) => !keptBeats.has(id)
        );
        if (removedBeats.length) {
          await tx.beat.deleteMany({ where: { id: { in: removedBeats } } });
        }
        const keptScenes = new Set(sceneIds);
        const removedScenes = [...oldScenes.keys()].filter(
          (id) => !keptScenes.has(id)
        );
        if (removedScenes.length) {
          await tx.scene.deleteMany({
            where: { storyId: story.id, id: { in: removedScenes } },
          });
        }

        const oldFocal = new Map(story.media.map((m) => [m.id, m]));
        for (const f of focal) {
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

  if (!saved) return { ok: false, reason: "conflict" };

  // The link follows the new title, apart from the save itself: only while
  // the story is still unpublished at this moment (a publish in another
  // window locks it), and a clash with a link just taken elsewhere simply
  // keeps the old one. `updatedAt` stays the save's own.
  if (slug) {
    await prisma.story
      .updateMany({
        where: { id: story.id, publishedAt: null, updatedAt: now },
        data: { slug, updatedAt: now },
      })
      .catch(() => {});
  }
  // Readers see the change: what's kept for its link (and a new one) goes.
  refreshStoryLinks(story.author.username, story.slug, ...(slug ? [slug] : []));

  // The songs changed: clear cover art no song page uses any more.
  const artOf = (settings: SceneSettings[]) =>
    settings.flatMap((s) => (s.song?.artworkPath ? [s.song.artworkPath] : []));
  const before = artOf(story.scenes.map((s) => s.settings as SceneSettings));
  const after = artOf(draft.scenes.map((s) => s.settings));
  if (!same([...before].sort(), [...after].sort())) {
    await removeOldArtwork(story.id, after, before).catch(() => {});
  }
  return { ok: true, savedAt: now.toISOString() };
}

/** True when `storyId` is one of `userId`'s stories. */
async function owns(userId: string, storyId: string): Promise<boolean> {
  const story = await prisma.story.findFirst({
    where: { id: storyId, authorId: userId },
    select: { id: true },
  });
  return !!story;
}

/**
 * Under Vercel's 4.5MB request limit (with room for the form around it), so
 * a photo that's too big gets "too-big" rather than a refused request. The
 * editor's 2048px JPEGs come in well under it.
 */
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

export type AddPhotoResult =
  | { ok: true; media: Media }
  | {
      ok: false;
      reason:
        | "signed-out"
        | "not-found"
        | "unreadable"
        | "too-big"
        | "full"
        | "failed";
    };

/**
 * Add a photo to one of your stories: made upright, resized, re-encoded
 * without metadata (no GPS location), stored in the `media` bucket and
 * listed with the story's photos. `formData` holds it as `photo`, and
 * optionally `replaces`: the id of this story's photo it's a sharper copy
 * of (an original dropped on the desktop Script), whose description,
 * caption, source and measured brightness it takes on.
 */
export async function addPhoto(
  storyId: string,
  formData: FormData
): Promise<AddPhotoResult> {
  if (!UUID.test(storyId)) return { ok: false, reason: "not-found" };
  const user = await getSignedIn();
  if (!user) return { ok: false, reason: "signed-out" };
  if (!(await owns(user.id, storyId))) {
    return { ok: false, reason: "not-found" };
  }

  // A story holds at most MAX_PHOTOS_PER_STORY photos. A sharper copy of
  // one it has (`replaces`) still comes in, the old copy staying to be
  // removed, but never past twice the limit: room to swap every photo
  // once, and no way round the limit by naming a photo it already has.
  const replacing = formData.get("replaces");
  const swapping =
    typeof replacing === "string" &&
    UUID.test(replacing) &&
    (await prisma.media.count({ where: { id: replacing, storyId } })) > 0;
  const count = await prisma.media.count({ where: { storyId } });
  if (count >= MAX_PHOTOS_PER_STORY * (swapping ? 2 : 1)) {
    return { ok: false, reason: "full" };
  }

  const file = formData.get("photo");
  if (!(file instanceof File) || !file.type.startsWith("image/")) {
    return { ok: false, reason: "unreadable" };
  }
  if (file.size > MAX_UPLOAD_BYTES) return { ok: false, reason: "too-big" };

  let photo: Awaited<ReturnType<typeof preparePhoto>>;
  try {
    photo = await preparePhoto(Buffer.from(await file.arrayBuffer()));
  } catch {
    return { ok: false, reason: "unreadable" };
  }

  // The same picture, sharper: it keeps what was known about the old copy.
  // Only a photo of this story (read here, never sent from the browser).
  const replaces = formData.get("replaces");
  const old =
    typeof replaces === "string" && UUID.test(replaces)
      ? await prisma.media.findFirst({
          where: { id: replaces, storyId },
          select: {
            alt: true,
            caption: true,
            luminance: true,
            sourceUrl: true,
            focalX: true,
            focalY: true,
          },
        })
      : null;
  const known = {
    alt: old?.alt ?? "Photo",
    caption: old?.caption ?? undefined,
    luminance: old?.luminance ?? undefined,
    sourceUrl: old?.sourceUrl ?? undefined,
  };

  // A new photo's focal point, guessed in the browser from its pixels
  // (`guessFocal`); a sharper copy keeps the old one's.
  const at = (name: string) => {
    const raw = formData.get(name);
    const v =
      typeof raw === "string" && /^\d*\.?\d+$/.test(raw) ? Number(raw) : NaN;
    return Number.isFinite(v) && v >= 0 && v <= 1 ? v : 0.5;
  };
  const focal = old
    ? { x: old.focalX, y: old.focalY }
    : { x: at("focalX"), y: at("focalY") };

  const id = randomUUID();
  const storagePath = `${storyFolder(storyId)}/${id}.jpg`;
  if (!(await storeJpeg(storagePath, photo.data))) {
    return { ok: false, reason: "failed" };
  }
  try {
    await prisma.media.create({
      data: {
        id,
        storyId,
        kind: "image",
        storagePath,
        width: photo.width,
        height: photo.height,
        focalX: focal.x,
        focalY: focal.y,
        // Descriptions come with the import step (build step 9), or from
        // the copy this one replaces.
        ...known,
      },
    });
  } catch {
    await removeFile(storagePath);
    return { ok: false, reason: "failed" };
  }
  return {
    ok: true,
    media: {
      id,
      kind: "image",
      storagePath,
      width: photo.width,
      height: photo.height,
      ...known,
      focal,
    },
  };
}

/** Cover art only ever comes from the music services' own image hosts. */
const ARTWORK_HOST = /(^|\.)(scdn\.co|spotifycdn\.com|mzstatic\.com)$/;
const MAX_ARTWORK_BYTES = 5 * 1024 * 1024;

/**
 * A response's body, or null once it passes `max` bytes: refused by its
 * stated length up front, and otherwise read in pieces and stopped as soon
 * as it goes over (never held whole first).
 */
async function readCapped(res: Response, max: number): Promise<Buffer | null> {
  if (Number(res.headers.get("content-length") ?? 0) > max) {
    await res.body?.cancel().catch(() => {});
    return null;
  }
  if (!res.body) return Buffer.alloc(0);
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel().catch(() => {});
      return null;
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}

/** Fetch cover art and store our own copy; its path, or undefined. */
async function copyArtwork(
  storyId: string,
  url: string
): Promise<string | undefined> {
  try {
    // Follow redirects by hand, so every hop is held to the same hosts.
    let next = new URL(url);
    let res: Response | null = null;
    for (let hop = 0; hop < 4; hop++) {
      if (next.protocol !== "https:" || !ARTWORK_HOST.test(next.hostname)) {
        return undefined;
      }
      res = await fetch(next, {
        redirect: "manual",
        signal: AbortSignal.timeout(8000),
      });
      const location = res.headers.get("location");
      if (res.status < 300 || res.status >= 400 || !location) break;
      next = new URL(location, next);
      res = null;
    }
    if (!res?.ok) return undefined;
    const bytes = await readCapped(res, MAX_ARTWORK_BYTES);
    if (!bytes) return undefined;
    const path = `${storyFolder(storyId)}/soundtrack-${randomUUID()}.jpg`;
    return (await storeJpeg(path, await prepareArtwork(bytes)))
      ? path
      : undefined;
  } catch {
    return undefined;
  }
}

export type FindSongResult =
  | {
      ok: true;
      song: Song;
      /** What couldn't be found, in plain words, for the writer. */
      missing: string[];
      /** Apple Music songs to choose from, when the match isn't sure. */
      appleChoices?: AppleChoice[];
    }
  | { ok: false; reason: "signed-out" | "not-found" | "not-a-link" };

/**
 * Look a song up from a Spotify or Apple Music link for one of your
 * stories: title, artist, both links, and its cover art copied into the
 * `media` bucket (never hotlinked). Whatever can't be found is listed so the
 * writer can fill it in.
 */
export async function findSong(
  storyId: string,
  link: string
): Promise<FindSongResult> {
  if (!UUID.test(storyId)) return { ok: false, reason: "not-found" };
  const user = await getSignedIn();
  if (!user) return { ok: false, reason: "signed-out" };
  if (!(await owns(user.id, storyId))) {
    return { ok: false, reason: "not-found" };
  }

  const song = await resolveSong(link.trim().slice(0, 500));
  if (!song) return { ok: false, reason: "not-a-link" };
  const missing = [...song.missing];
  const artworkPath = song.artworkUrl
    ? await copyArtwork(storyId, song.artworkUrl)
    : undefined;
  if (song.artworkUrl && !artworkPath) missing.push("the cover art");
  // Not on Apple Music, as far as the search goes: its button searches.
  if (isSearchLink(song.appleMusicUrl) && !song.appleChoices?.length) {
    missing.push("the song on Apple Music (its button searches for it)");
  }

  return {
    ok: true,
    song: {
      title: (song.title ?? "").slice(0, 300),
      artist: (song.artist ?? "").slice(0, 300),
      ...(song.spotifyUrl && { spotifyUrl: song.spotifyUrl }),
      ...(song.appleMusicUrl && { appleMusicUrl: song.appleMusicUrl }),
      ...(artworkPath && { artworkPath }),
    },
    missing: [...new Set(missing)],
    ...(song.appleChoices?.length && { appleChoices: song.appleChoices }),
  };
}

export type AppleChoicesResult =
  | { ok: true; choices: AppleChoice[]; searchUrl: string }
  | { ok: false; reason: "signed-out" | "not-found" };

/**
 * Apple Music songs for a song page's title and artist, best first, so the
 * writer can pick another (the song sheet's Change). `searchUrl` is the
 * fallback: a search for the song.
 */
export async function appleMusicChoices(
  storyId: string,
  title: string,
  artist: string
): Promise<AppleChoicesResult> {
  if (!UUID.test(storyId)) return { ok: false, reason: "not-found" };
  const user = await getSignedIn();
  if (!user) return { ok: false, reason: "signed-out" };
  if (!(await owns(user.id, storyId))) {
    return { ok: false, reason: "not-found" };
  }
  const found = await findAppleSong(title.slice(0, 300), artist.slice(0, 300));
  return {
    ok: true,
    choices: found.choices,
    searchUrl: isSearchLink(found.url)
      ? found.url
      : appleMusicSearchUrl(splitSpotifyTitle(title).base, artist),
  };
}

export type RemovePhotoResult =
  { ok: true } | { ok: false; reason: "signed-out" | "not-found" | "in-use" };

/**
 * Delete one of your story's photos that nothing uses (no scene, not the
 * title page), file and all, to save storage. Seed photos keep their file.
 */
export async function removePhoto(
  storyId: string,
  mediaId: string
): Promise<RemovePhotoResult> {
  if (!UUID.test(storyId) || !UUID.test(mediaId)) {
    return { ok: false, reason: "not-found" };
  }
  const user = await getSignedIn();
  if (!user) return { ok: false, reason: "signed-out" };
  const media = await prisma.media.findFirst({
    where: { id: mediaId, storyId, story: { authorId: user.id } },
    select: {
      storagePath: true,
      _count: { select: { scenes: true } },
      story: { select: { coverMediaId: true } },
    },
  });
  if (!media) return { ok: false, reason: "not-found" };
  // In use as saved (the editor may not have saved a swap yet).
  if (media._count.scenes > 0 || media.story.coverMediaId === mediaId) {
    return { ok: false, reason: "in-use" };
  }
  try {
    await prisma.media.delete({ where: { id: mediaId } });
  } catch {
    // A save just put it back in a scene (the foreign key refuses).
    return { ok: false, reason: "in-use" };
  }
  if (media.storagePath.startsWith(`${storyFolder(storyId)}/`)) {
    await removeFile(media.storagePath).catch(() => {});
  }
  return { ok: true };
}

export type PublishResult =
  | { ok: true; slug: string; publishedAt: string }
  | {
      ok: false;
      reason:
        | "signed-out"
        | "not-found"
        | "bad-link"
        | "link-taken"
        | "no-scenes"
        | "failed";
    };

/** Refresh the pages that show a story's status: Your stories, and its
 * reader (and what's kept for each link it had or has). */
function refreshStoryPages(username: string, ...slugs: string[]) {
  revalidatePath("/stories");
  for (const slug of slugs) revalidatePath(storyPath(username, slug));
  refreshStoryLinks(username, ...slugs);
}

/**
 * Make one of your stories Live (DESIGN-SYSTEM.md → Publish). At the first
 * publish the link is set (`slug`: checked for form and that no other of
 * your stories has it) and locks for good; after that the slug given is
 * ignored and the locked one kept. A story needs at least one scene.
 */
export async function publishStory(
  storyId: string,
  slug: string
): Promise<PublishResult> {
  if (!UUID.test(storyId)) return { ok: false, reason: "not-found" };
  const user = await getSignedIn();
  if (!user) return { ok: false, reason: "signed-out" };
  const story = await prisma.story.findFirst({
    where: { id: storyId, authorId: user.id },
    select: {
      id: true,
      slug: true,
      publishedAt: true,
      updatedAt: true,
      coverMediaId: true,
      author: { select: { username: true } },
      scenes: { select: { settings: true } },
    },
  });
  if (!story) return { ok: false, reason: "not-found" };
  const scenes = story.scenes.map((s) => ({
    settings: s.settings as SceneSettings,
  }));
  if (!hasSomethingToRead(story.coverMediaId, scenes)) {
    return { ok: false, reason: "no-scenes" };
  }

  // Locked once published; until then, the writer's choice.
  const link = story.publishedAt ? story.slug : slug.trim().toLowerCase();
  if (!story.publishedAt) {
    if (!isValidSlug(link)) return { ok: false, reason: "bad-link" };
    const taken = await takenSlugs(user.id, link, story.id);
    if (taken.has(link)) return { ok: false, reason: "link-taken" };
  }
  const publishedAt = story.publishedAt ?? new Date();
  try {
    const changed = await setStatusKeepingSave(story.id, story.updatedAt, {
      status: "published",
      slug: link,
      publishedAt,
    });
    if (!changed) return { ok: false, reason: "failed" };
    refreshStoryPages(story.author.username, link, story.slug);
    return {
      ok: true,
      slug: link,
      publishedAt: publishedAt.toISOString(),
    };
  } catch (error) {
    const clash =
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002";
    return { ok: false, reason: clash ? "link-taken" : "failed" };
  }
}

/**
 * Publish or unpublish without touching the editor's save check: status
 * isn't an edit, so the story keeps its `updatedAt` (the next autosave
 * doesn't see a conflict). Written only while `updatedAt` is still what
 * was read, so an autosave landing in between is never wound back; then
 * read again and retried. False when the story is gone, or it kept
 * changing.
 */
async function setStatusKeepingSave(
  id: string,
  updatedAt: Date,
  data: Prisma.StoryUpdateManyMutationInput
): Promise<boolean> {
  let seen: Date | undefined = updatedAt;
  for (let attempt = 0; attempt < 3 && seen; attempt++) {
    const { count } = await prisma.story.updateMany({
      where: { id, updatedAt: seen },
      data: { ...data, updatedAt: seen },
    });
    if (count) return true;
    seen = (
      await prisma.story.findUnique({
        where: { id },
        select: { updatedAt: true },
      })
    )?.updatedAt;
  }
  return false;
}

export type UnpublishResult =
  { ok: true } | { ok: false; reason: "signed-out" | "not-found" | "failed" };

/**
 * Take one of your Live stories back to Draft: its link stops working
 * until it's published again (with the same link: it stays locked).
 */
export async function unpublishStory(
  storyId: string
): Promise<UnpublishResult> {
  if (!UUID.test(storyId)) return { ok: false, reason: "not-found" };
  const user = await getSignedIn();
  if (!user) return { ok: false, reason: "signed-out" };
  const story = await prisma.story.findFirst({
    where: { id: storyId, authorId: user.id },
    select: {
      id: true,
      slug: true,
      updatedAt: true,
      author: { select: { username: true } },
    },
  });
  if (!story) return { ok: false, reason: "not-found" };
  try {
    const changed = await setStatusKeepingSave(story.id, story.updatedAt, {
      status: "draft",
    });
    if (!changed) return { ok: false, reason: "failed" };
  } catch {
    return { ok: false, reason: "failed" };
  }
  refreshStoryPages(story.author.username, story.slug);
  return { ok: true };
}

/**
 * Is this link free for one of your stories (no other of your stories has
 * it)? For the Publish sheet's check as the writer types.
 */
export async function isSlugFree(
  storyId: string,
  slug: string
): Promise<boolean> {
  if (!UUID.test(storyId) || !isValidSlug(slug)) return false;
  const user = await getSignedIn();
  if (!user) return false;
  return !(await takenSlugs(user.id, slug, storyId)).has(slug);
}

export type PublishState = { live: boolean; lockedSlug: string | null };

/**
 * A story's publish state as it is now (for the Publish sheet as it opens:
 * another window, or Your stories, may have published or unpublished it).
 * Null when it isn't one of your stories.
 */
export async function getPublishState(
  storyId: string
): Promise<PublishState | null> {
  if (!UUID.test(storyId)) return null;
  const user = await getSignedIn();
  if (!user) return null;
  const story = await prisma.story.findFirst({
    where: { id: storyId, authorId: user.id },
    select: { status: true, slug: true, publishedAt: true },
  });
  if (!story) return null;
  return {
    live: story.status === "published",
    lockedSlug: story.publishedAt ? story.slug : null,
  };
}

export type SavePostResult =
  | {
      ok: true;
      url: string | null;
      /** What the end card shows now. */
      link: ReaderLink | undefined;
    }
  | {
      ok: false;
      reason: "signed-out" | "not-a-post" | "not-found" | "failed";
    };

/**
 * Save a story's original post (or remove it: nothing typed), where its end
 * card sends readers. A page that isn't there is refused; one that turns our
 * server away is taken as typed. Not for a story from a Riff piece: that
 * link is how it goes back to Riff.
 */
export async function saveOriginalPost(
  storyId: string,
  typed: string
): Promise<SavePostResult> {
  if (!UUID.test(storyId)) return { ok: false, reason: "failed" };
  const user = await getSignedIn();
  if (!user) return { ok: false, reason: "signed-out" };
  if (typeof typed !== "string" || typed.length > 2000) {
    return { ok: false, reason: "not-a-post" };
  }
  const story = await prisma.story.findFirst({
    where: { id: storyId, authorId: user.id },
    select: {
      slug: true,
      sourceUrl: true,
      updatedAt: true,
      author: {
        select: {
          username: true,
          linkUrl: true,
          linkKind: true,
          linkName: true,
          linkLogo: true,
        },
      },
    },
  });
  if (!story || (story.sourceUrl && !originalPost(story.sourceUrl))) {
    return { ok: false, reason: "failed" };
  }

  let url: string | null = null;
  if (typed.trim()) {
    const address = readPostAddress(typed);
    // A Riff piece's own page isn't one to send readers to.
    if (!address || !originalPost(address.url)) {
      return { ok: false, reason: "not-a-post" };
    }
    const page = await fetchRemote(new URL(address.url), {
      allow: () => true,
      maxBytes: 5 * 1024 * 1024,
      timeoutMs: 10_000,
      accept: "text/html",
    });
    if (
      !page.ok &&
      (page.status === 404 ||
        page.status === 410 ||
        (!address.substack &&
          (page.status === "failed" || page.status === "blocked")))
    ) {
      return { ok: false, reason: "not-found" };
    }
    // Where a Substack address leads: a publication's own domain.
    const final =
      page.ok && address.substack ? readPostAddress(page.url.href) : null;
    url = final?.url ?? address.url;
  }
  try {
    // Not an edit to the story itself: the next autosave sees no conflict.
    const changed = await setStatusKeepingSave(storyId, story.updatedAt, {
      sourceUrl: url,
    });
    if (!changed) return { ok: false, reason: "failed" };
  } catch {
    return { ok: false, reason: "failed" };
  }
  refreshStoryLinks(story.author.username, story.slug);
  return { ok: true, url, link: toEndLink(url, story.author) };
}
