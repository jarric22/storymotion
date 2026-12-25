import "server-only";
import { prisma } from "@/lib/prisma";
import { MAX_SLUG } from "./slug";

/**
 * The writer's link names already in use, apart from one story's own
 * (when that story is the one moving): the base and its numbered forms.
 * A long base is shortened to fit its number (`numberedSlug`), so the
 * search is by the shortest it can become (room for `-999`); anything
 * else it finds is harmless. Addresses a story of theirs had before
 * another writer made it theirs count too: they forward to it, and a new
 * story there would break links already shared.
 */
export async function takenSlugs(
  authorId: string,
  base: string,
  exceptStoryId?: string
): Promise<Set<string>> {
  const slug = {
    startsWith: base.slice(0, MAX_SLUG - 4).replace(/-+$/, ""),
  };
  const [rows, moves] = await Promise.all([
    prisma.story.findMany({
      where: {
        authorId,
        slug,
        ...(exceptStoryId ? { id: { not: exceptStoryId } } : {}),
      },
      select: { slug: true },
    }),
    prisma.profile
      .findUnique({ where: { id: authorId }, select: { username: true } })
      .then((author) =>
        author
          ? prisma.storyMove.findMany({
              where: { username: author.username, slug },
              select: { slug: true },
            })
          : []
      ),
  ]);
  return new Set([...rows, ...moves].map((r) => r.slug));
}
