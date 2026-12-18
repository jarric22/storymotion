/**
 * Load a story from a JSON file into a database, under an owner.
 *
 *   npm run story:import:dev  -- <story.json> --owner <email>
 *   npm run story:import:prod -- <story.json> --owner <email>
 *
 * The file is a `Story` (src/lib/story/types.ts). Its ids can be anything:
 * every story, scene, beat and photo gets a fresh id, with the links between
 * them kept. The owner must have signed up already (their profile exists).
 * All or nothing: it refuses if the owner already has a story with that
 * slug, and a failure part-way leaves the database as it was.
 *
 * Photos: when the file came from another project (its `photoBase` isn't
 * this project's bucket), each photo and soundtrack cover is downloaded
 * from there and stored in this project's `media` bucket under the new
 * story's folder (`stories/<id>/`), before anything is written to the
 * database; if the import then fails, those files are removed again. From
 * the same project, the photos are shared as they are.
 *
 * Story files hold personal writing: keep them out of the repo (for example
 * in the git-ignored `docs/`).
 */
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import prismaPkg from "@prisma/client";
import type { Prisma } from "@prisma/client";
import { createClient } from "@supabase/supabase-js";
import type { Story } from "../src/lib/story/types.ts";

const { PrismaClient } = prismaPkg;

function usage(message: string): never {
  console.error(`${message}\n
Usage: npm run story:import:dev -- <story.json> --owner <email>`);
  process.exit(1);
}

const args = process.argv.slice(2);
const ownerFlag = args.indexOf("--owner");
const ownerEmail = ownerFlag >= 0 ? args[ownerFlag + 1] : undefined;
const file = args.find((a, i) => !a.startsWith("--") && i !== ownerFlag + 1);
if (!file) usage("Which story file?");
if (!ownerEmail) usage("Whose story is it? Pass --owner <email>.");

const story = JSON.parse(await readFile(file, "utf8")) as Story & {
  photoBase?: string;
};

// Check the story hangs together before touching the database.
const mediaIds = new Set(story.media.map((m) => m.id));
for (const scene of story.scenes) {
  if (!mediaIds.has(scene.mediaId)) {
    usage(
      `Scene ${scene.id} uses photo ${scene.mediaId}, which isn't in media.`
    );
  }
}
if (!story.coverMediaId || !mediaIds.has(story.coverMediaId)) {
  usage(`The cover photo ${story.coverMediaId} isn't in media.`);
}

const prisma = new PrismaClient();
try {
  const owner = await prisma.profile.findUnique({
    where: { email: ownerEmail },
  });
  if (!owner) usage(`No account for ${ownerEmail}. Sign up first.`);
  const taken = await prisma.story.findUnique({
    where: { authorId_slug: { authorId: owner.id, slug: story.slug } },
  });
  if (taken) {
    usage(
      `${ownerEmail} already has a story at /${owner.username}/${story.slug}.`
    );
  }

  const newId = new Map(story.media.map((m) => [m.id, randomUUID()]));
  const json = (value: object) => value as Prisma.InputJsonValue;
  const storyId = randomUUID();

  // Photos from another project: copy each file into this one first.
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const here = supabaseUrl
    ? `${supabaseUrl}/storage/v1/object/public/media/`
    : undefined;
  const copying = !!story.photoBase && story.photoBase !== here;
  /** Old storage path → new one (unchanged when not copying). */
  const newPath = new Map<string, string>();
  const stored: string[] = [];
  const bucket =
    copying && supabaseUrl && serviceKey
      ? createClient(supabaseUrl, serviceKey, {
          auth: { persistSession: false, autoRefreshToken: false },
        }).storage.from("media")
      : null;
  if (copying && !bucket) {
    usage(
      "Copying photos needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY."
    );
  }
  const copy = async (from: string, to: string) => {
    const res = await fetch(`${story.photoBase}${from}`);
    if (!res.ok) throw new Error(`Couldn't download ${from} (${res.status}).`);
    const data = Buffer.from(await res.arrayBuffer());
    const { error } = await bucket!.upload(to, data, {
      contentType: "image/jpeg",
      upsert: false,
    });
    if (error) throw new Error(`Couldn't store ${to}: ${error.message}`);
    stored.push(to);
    newPath.set(from, to);
  };
  const artworkOf = (scene: Story["scenes"][number]) =>
    scene.settings.song?.artworkPath;
  try {
    if (copying) {
      let done = 0;
      for (const m of story.media) {
        if (newPath.has(m.storagePath)) continue;
        await copy(m.storagePath, `stories/${storyId}/${newId.get(m.id)}.jpg`);
        console.log(`Copied photo ${++done} of ${story.media.length}`);
      }
      for (const scene of story.scenes) {
        const art = artworkOf(scene);
        if (art && !newPath.has(art)) {
          await copy(art, `stories/${storyId}/soundtrack-${randomUUID()}.jpg`);
        }
      }
    }
  } catch (error) {
    if (stored.length) await bucket!.remove(stored);
    throw error;
  }
  const pathOf = (path: string) => newPath.get(path) ?? path;
  const sceneSettings = (scene: Story["scenes"][number]) => {
    const art = artworkOf(scene);
    return art && scene.settings.song
      ? {
          ...scene.settings,
          song: { ...scene.settings.song, artworkPath: pathOf(art) },
        }
      : scene.settings;
  };

  const created = await prisma
    .$transaction(
      async (tx) => {
        const row = await tx.story.create({
          data: {
            id: storyId,
            authorId: owner.id,
            title: story.title,
            byline: story.byline,
            slug: story.slug,
            status: story.status,
            mode: story.mode,
            sourceUrl: story.sourceUrl,
            publishedAt: story.publishedAt ? new Date(story.publishedAt) : null,
            settings: json(story.settings),
          },
        });
        await tx.media.createMany({
          data: story.media.map((m) => ({
            id: newId.get(m.id)!,
            storyId: row.id,
            kind: m.kind,
            storagePath: pathOf(m.storagePath),
            width: m.width,
            height: m.height,
            alt: m.alt,
            caption: m.caption,
            focalX: m.focal.x,
            focalY: m.focal.y,
            luminance: m.luminance,
            sourceUrl: m.sourceUrl,
          })),
        });
        for (const [position, scene] of story.scenes.entries()) {
          await tx.scene.create({
            data: {
              storyId: row.id,
              position,
              mediaId: newId.get(scene.mediaId)!,
              settings: json(sceneSettings(scene)),
              beats: {
                create: scene.beats.map((beat, beatPosition) => ({
                  position: beatPosition,
                  text: beat.text,
                  settings: json(beat.settings),
                })),
              },
            },
          });
        }
        return tx.story.update({
          where: { id: row.id },
          data: { coverMediaId: newId.get(story.coverMediaId!)! },
        });
      },
      { timeout: 60_000 }
    )
    .catch(async (error) => {
      // The story didn't go in: its copied files go too.
      if (stored.length) await bucket!.remove(stored);
      throw error;
    });

  const beats = story.scenes.reduce((n, s) => n + s.beats.length, 0);
  console.log(
    `Imported "${created.title}" (/${owner.username}/${created.slug}) for ${ownerEmail}: ` +
      `${story.scenes.length} scenes, ${beats} beats, ${story.media.length} photos.`
  );
} finally {
  await prisma.$disconnect();
}
