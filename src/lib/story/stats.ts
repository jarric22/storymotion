import { prisma } from "@/lib/prisma";

/** How far back the stats look: the last 30 days, or since the start. */
export type StatsRange = "30d" | "all";

export interface StoryStats {
  id: string;
  title: string;
  slug: string;
  live: boolean;
  views: number;
  clicks: number;
}

/**
 * A writer's stories with their views and Substack clicks, most viewed
 * first. Every Live story, and any other that had readers in this range (a
 * story taken back to Draft keeps its numbers). Server only: pass the
 * signed-in writer's own id.
 */
export async function getWriterStats(
  userId: string,
  range: StatsRange
): Promise<StoryStats[]> {
  const counted = {
    story: { authorId: userId },
    ...(range === "30d" && {
      createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
    }),
  };
  const [stories, views, clicks] = await Promise.all([
    prisma.story.findMany({
      where: { authorId: userId },
      orderBy: { publishedAt: "desc" },
      select: { id: true, title: true, slug: true, status: true },
    }),
    prisma.storyView.groupBy({
      by: ["storyId"],
      where: counted,
      _count: { _all: true },
    }),
    prisma.substackClick.groupBy({
      by: ["storyId"],
      where: counted,
      _count: { _all: true },
    }),
  ]);
  const viewsOf = new Map(views.map((v) => [v.storyId, v._count._all]));
  const clicksOf = new Map(clicks.map((c) => [c.storyId, c._count._all]));
  return stories
    .map(({ status, ...story }) => ({
      ...story,
      live: status === "published",
      views: viewsOf.get(story.id) ?? 0,
      clicks: clicksOf.get(story.id) ?? 0,
    }))
    .filter((s) => s.live || s.views > 0 || s.clicks > 0)
    .sort((a, b) => b.views - a.views || b.clicks - a.clicks);
}

/** Clicks as a share of views: "12%", or a dash with no views to share. */
export function clickRate(views: number, clicks: number): string {
  if (views === 0) return "–";
  // Someone can click twice in one visit: never more than everyone.
  const percent = Math.min(100, (clicks / views) * 100);
  if (percent > 0 && percent < 1) return "<1%";
  return `${Math.round(percent)}%`;
}
