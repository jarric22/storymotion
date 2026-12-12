import "server-only";
import { prisma } from "@/lib/prisma";

/**
 * The writer's link names already in use, apart from one story's own
 * (when that story is the one moving).
 */
export async function takenSlugs(
  authorId: string,
  base: string,
  exceptStoryId?: string
): Promise<Set<string>> {
  const rows = await prisma.story.findMany({
    where: {
      authorId,
      slug: { startsWith: base },
      ...(exceptStoryId ? { id: { not: exceptStoryId } } : {}),
    },
    select: { slug: true },
  });
  return new Set(rows.map((r) => r.slug));
}
