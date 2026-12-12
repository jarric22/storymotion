import "server-only";
import { prisma } from "@/lib/prisma";
import { MAX_SLUG } from "./slug";

/**
 * The writer's link names already in use, apart from one story's own
 * (when that story is the one moving): the base and its numbered forms.
 * A long base is shortened to fit its number (`numberedSlug`), so the
 * search is by the shortest it can become (room for `-999`); anything
 * else it finds is harmless.
 */
export async function takenSlugs(
  authorId: string,
  base: string,
  exceptStoryId?: string
): Promise<Set<string>> {
  const rows = await prisma.story.findMany({
    where: {
      authorId,
      slug: { startsWith: base.slice(0, MAX_SLUG - 4).replace(/-+$/, "") },
      ...(exceptStoryId ? { id: { not: exceptStoryId } } : {}),
    },
    select: { slug: true },
  });
  return new Set(rows.map((r) => r.slug));
}
