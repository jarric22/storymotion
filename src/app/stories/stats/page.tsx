import type { Metadata } from "next";
import Link from "next/link";
import { ColorBars } from "@/components/ui/ColorBars";
import { ChevronLeftIcon } from "@/components/ui/icons";
import { StatusDot } from "@/components/ui/StatusDot";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { storyPath } from "@/lib/story/db";
import { clickRate, getWriterStats, type StatsRange } from "@/lib/story/stats";

export const metadata: Metadata = {
  title: "Stats · Antenna",
  robots: { index: false },
};

/** The ranges: `?range=`, so each is a link. */
const RANGES: { range: StatsRange; label: string; href: string }[] = [
  { range: "30d", label: "Last 30 days", href: "/stories/stats" },
  { range: "all", label: "All time", href: "/stories/stats?range=all" },
];

const number = (n: number) => n.toLocaleString("en-US");

/** One overall number, large, under its label. */
function Total({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-md border border-border bg-surface p-4">
      <dt className="type-label text-ink-muted">{label}</dt>
      <dd className="type-display-page text-ink">{value}</dd>
    </div>
  );
}

/**
 * Stats (DESIGN-SYSTEM.md → Stats): how many readers opened the writer's
 * stories and how many went on to their Substack: everything together, then
 * story by story, most viewed first.
 */
export default async function StatsPage({
  searchParams,
}: PageProps<"/stories/stats">) {
  const user = await requireUser();
  const range: StatsRange =
    (await searchParams).range === "all" ? "all" : "30d";
  const [profile, stories] = await Promise.all([
    prisma.profile.findUnique({
      where: { id: user.id },
      select: { username: true, substackUrl: true },
    }),
    getWriterStats(user.id, range),
  ]);
  const views = stories.reduce((n, s) => n + s.views, 0);
  const clicks = stories.reduce((n, s) => n + s.clicks, 0);

  return (
    <div className="flex min-h-dvh flex-col">
      <ColorBars />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-4 pt-8 pb-16 md:px-6">
        <header className="flex items-center gap-2">
          <Link
            href="/stories"
            aria-label="Your stories"
            className="-ml-3 flex size-11 shrink-0 items-center justify-center rounded-md text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
          >
            <ChevronLeftIcon />
          </Link>
          <h1 className="type-display-page">Stats</h1>
        </header>

        <nav
          aria-label="Time range"
          className="flex self-start rounded-sm bg-surface-alt p-[3px]"
        >
          {RANGES.map((r) => (
            <Link
              key={r.range}
              href={r.href}
              aria-current={range === r.range ? "page" : undefined}
              className={`flex min-h-9 items-center rounded-sm px-3 type-ui-small transition-colors focus-visible:outline-2 focus-visible:outline-accent ${range === r.range ? "bg-control text-ink" : "text-ink-muted hover:text-ink"}`}
            >
              {r.label}
            </Link>
          ))}
        </nav>

        <section aria-label="All stories" className="flex flex-col gap-3">
          <dl className="grid grid-cols-3 gap-2 sm:gap-4">
            <Total label="Views" value={number(views)} />
            <Total label="Clicks" value={number(clicks)} />
            <Total label="Click rate" value={clickRate(views, clicks)} />
          </dl>
          <p className="type-ui-small text-ink-muted">
            {profile?.substackUrl
              ? "Clicks are readers who went on to your Substack. Your own visits aren't counted."
              : "Add your Substack in your account (your initial, on Your stories) and clicks to it show here."}
          </p>
        </section>

        {profile && stories.length > 0 ? (
          <table className="w-full table-fixed border-collapse text-left">
            <thead>
              <tr className="border-b border-border-strong type-label text-ink-muted">
                <th scope="col" className="py-2 font-normal">
                  Story
                </th>
                <th scope="col" className="w-16 py-2 text-right font-normal">
                  Views
                </th>
                <th scope="col" className="w-18 py-2 text-right font-normal">
                  Clicks
                </th>
                <th
                  scope="col"
                  className="hidden w-28 py-2 text-right font-normal sm:table-cell"
                >
                  Click rate
                </th>
              </tr>
            </thead>
            <tbody>
              {stories.map((story) => (
                <tr key={story.id} className="border-b border-border">
                  <th scope="row" className="py-3 pr-3 font-normal">
                    <Link
                      href={
                        story.live
                          ? storyPath(profile.username, story.slug)
                          : `/edit/${story.id}`
                      }
                      className="line-clamp-2 rounded-sm type-ui-body text-ink underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-accent"
                    >
                      {story.title}
                    </Link>
                    {!story.live && <StatusDot status="draft" label="Draft" />}
                  </th>
                  <td className="py-3 text-right type-ui-body text-ink tabular-nums">
                    {number(story.views)}
                  </td>
                  <td className="py-3 text-right type-ui-body text-ink tabular-nums">
                    {number(story.clicks)}
                  </td>
                  <td className="hidden py-3 text-right type-ui-body text-ink-muted tabular-nums sm:table-cell">
                    {clickRate(story.views, story.clicks)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="type-ui-body text-ink-muted">
            Publish a story and its readers show up here.
          </p>
        )}
      </main>
    </div>
  );
}
