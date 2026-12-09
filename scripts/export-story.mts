/**
 * Save a story from a database to a JSON file: a backup that
 * `story:import:*` can load again.
 *
 *   npm run story:export:dev  -- <username>/<slug> <out.json>
 *   npm run story:export:prod -- <username>/<slug> <out.json>
 *
 * Story files hold personal writing: keep them out of the repo (for example
 * in the git-ignored `docs/`).
 */
import { writeFile } from "node:fs/promises";
import prismaPkg from "@prisma/client";
import { storyInclude, toStory } from "../src/lib/story/story-rows.ts";

const { PrismaClient } = prismaPkg;

const [link, out] = process.argv.slice(2);
const [username, slug] = link?.split("/") ?? [];
if (!username || !slug || !out) {
  console.error(
    "Usage: npm run story:export:dev -- <username>/<slug> <out.json>"
  );
  process.exit(1);
}

const prisma = new PrismaClient();
try {
  const row = await prisma.story.findFirst({
    where: { slug, author: { username } },
    include: storyInclude,
  });
  if (!row) {
    console.error(`No story at /${username}/${slug}.`);
    process.exit(1);
  }
  const story = toStory(row);
  await writeFile(out, JSON.stringify(story, null, 2) + "\n");
  const beats = story.scenes.reduce((n, s) => n + s.beats.length, 0);
  console.log(
    `Saved "${story.title}" to ${out}: ${story.scenes.length} scenes, ${beats} beats, ${story.media.length} photos.`
  );
} finally {
  await prisma.$disconnect();
}
