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
 * Story files hold personal writing: keep them out of the repo (for example
 * in the git-ignored `docs/`).
 */
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import prismaPkg from "@prisma/client";
import type { Prisma } from "@prisma/client";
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

const story = JSON.parse(await readFile(file, "utf8")) as Story;

// Check the story hangs together before touching the database.
const mediaIds = new Set(story.media.map((m) => m.id));
for (const scene of story.scenes) {
  if (!mediaIds.has(scene.mediaId)) {
    usage(
      `Scene ${scene.id} uses photo ${scene.mediaId}, which isn't in media.`
    );
  }
}
if (!mediaIds.has(story.coverMediaId)) {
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

  const created = await prisma.$transaction(
    async (tx) => {
      const row = await tx.story.create({
        data: {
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
          storagePath: m.storagePath,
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
            settings: json(scene.settings),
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
        data: { coverMediaId: newId.get(story.coverMediaId)! },
      });
    },
    { timeout: 60_000 }
  );

  const beats = story.scenes.reduce((n, s) => n + s.beats.length, 0);
  console.log(
    `Imported "${created.title}" (/${owner.username}/${created.slug}) for ${ownerEmail}: ` +
      `${story.scenes.length} scenes, ${beats} beats, ${story.media.length} photos.`
  );
} finally {
  await prisma.$disconnect();
}
