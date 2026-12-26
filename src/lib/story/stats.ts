import { prisma } from "@/lib/prisma";
import { isViewSource, SOURCE_LABELS, type ViewSource } from "./source";

/** How far back the stats look: the last 30 days, or since the start. */
export type StatsRange = "30d" | "all";

/** Null: nothing said where they came from. */
export interface SourceCount {
  source: ViewSource | null;
  views: number;
}

export interface StoryStats {
  id: string;
  title: string;
  slug: string;
  live: boolean;
  views: number;
  /** The views a reader's share brought (counted in `views` too). */
  fromShares: number;
  /** The views that reached the ending. */
  finished: number;
  /** Views by the kind of place they came from, most first. */
  sources: SourceCount[];
  shares: number;
  clicks: number;
}

/**
 * A writer's stories with their views, shares and link clicks, most viewed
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
  const [stories, views, shares, clicks] = await Promise.all([
    prisma.story.findMany({
      where: { authorId: userId },
      orderBy: { publishedAt: "desc" },
      select: { id: true, title: true, slug: true, status: true },
    }),
    prisma.storyView.groupBy({
      by: ["storyId", "source", "fromShare", "finished"],
      where: counted,
      _count: { _all: true },
    }),
    prisma.storyShare.groupBy({
      by: ["storyId"],
      where: counted,
      _count: { _all: true },
    }),
    prisma.linkClick.groupBy({
      by: ["storyId"],
      where: counted,
      _count: { _all: true },
    }),
  ]);
  const byStory = (rows: { storyId: string; _count: { _all: number } }[]) =>
    new Map(rows.map((r) => [r.storyId, r._count._all]));
  const sharesOf = byStory(shares);
  const clicksOf = byStory(clicks);
  return stories
    .map(({ status, ...story }) => ({
      ...story,
      live: status === "published",
      ...countViews(views.filter((v) => v.storyId === story.id)),
      shares: sharesOf.get(story.id) ?? 0,
      clicks: clicksOf.get(story.id) ?? 0,
    }))
    .filter((s) => s.live || s.views > 0 || s.shares > 0 || s.clicks > 0)
    .sort((a, b) => b.views - a.views || b.clicks - a.clicks);
}

/** One story's views, added up from its groups. */
function countViews(
  groups: {
    source: string | null;
    fromShare: boolean;
    finished: boolean;
    _count: { _all: number };
  }[]
) {
  const sum = (some: typeof groups) =>
    some.reduce((n, g) => n + g._count._all, 0);
  return {
    views: sum(groups),
    fromShares: sum(groups.filter((g) => g.fromShare)),
    finished: sum(groups.filter((g) => g.finished)),
    sources: addSources(
      groups.map((g) => ({
        source: isViewSource(g.source) ? g.source : null,
        views: g._count._all,
      }))
    ),
  };
}

/** The same places together, most views first, the unknown last. */
export function addSources(counts: SourceCount[]): SourceCount[] {
  const total = new Map<ViewSource | null, number>();
  for (const { source, views } of counts) {
    total.set(source, (total.get(source) ?? 0) + views);
  }
  return [...total]
    .map(([source, views]) => ({ source, views }))
    .sort(
      (a, b) =>
        Number(a.source === null) - Number(b.source === null) ||
        b.views - a.views
    );
}

export const sourceLabel = (source: ViewSource | null): string =>
  source ? SOURCE_LABELS[source] : "Unknown";

/** A part of the views: "12%", or a dash with no views. */
export function rate(part: number, views: number): string {
  if (views === 0) return "–";
  // Someone can click twice in one visit: never more than everyone.
  const percent = Math.min(100, (part / views) * 100);
  if (percent > 0 && percent < 1) return "<1%";
  return `${Math.round(percent)}%`;
}
