import { originalPost } from "@/integrations/riff/config";
import type { Metadata } from "next";
import Link from "next/link";
import { ReaderLinkForm } from "@/components/stories/ReaderLinkForm";
import { ColorBars } from "@/components/ui/ColorBars";
import { ChevronLeftIcon } from "@/components/ui/icons";
import { StatusDot } from "@/components/ui/StatusDot";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { toReaderLink } from "@/lib/reader-link";
import { storyPath } from "@/lib/story/link";
import {
  addSources,
  getWriterStats,
  rate,
  sourceLabel,
  type StatsRange,
} from "@/lib/story/stats";

export const metadata: Metadata = {
  title: "Readers · Antenna",
  robots: { index: false },
};

/** The ranges: `?range=`, so each is a link. */
const RANGES: { range: StatsRange; label: string; href: string }[] = [
  { range: "30d", label: "Last 30 days", href: "/stories/readers" },
  { range: "all", label: "All time", href: "/stories/readers?range=all" },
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
 * Readers (DESIGN-SYSTEM.md → Readers): where the writer writes (what a
 * story ends with when it has no original post), then how many opened their stories, shared them and followed
 * that link: everything together, then story by story, most viewed first.
 */
export default async function ReadersPage({
  searchParams,
}: PageProps<"/stories/readers">) {
  const user = await requireUser();
  const range: StatsRange =
    (await searchParams).range === "all" ? "all" : "30d";
  const [profile, stories, posts] = await Promise.all([
    prisma.profile.findUnique({
      where: { id: user.id },
      select: {
        username: true,
        linkUrl: true,
        linkKind: true,
        linkName: true,
        linkLogo: true,
      },
    }),
    getWriterStats(user.id, range),
    // Stories whose end card leads to their original post: not a Riff
    // piece's link, which readers are never sent to (`originalPost`).
    prisma.story
      .findMany({
        where: { authorId: user.id, NOT: { sourceUrl: null } },
        select: { sourceUrl: true },
      })
      .then((rows) => rows.filter((r) => originalPost(r.sourceUrl)).length),
  ]);
  const views = stories.reduce((n, s) => n + s.views, 0);
  const finished = stories.reduce((n, s) => n + s.finished, 0);
  const shares = stories.reduce((n, s) => n + s.shares, 0);
  const fromShares = stories.reduce((n, s) => n + s.fromShares, 0);
  const sources = addSources(stories.flatMap((s) => s.sources));
  const clicks = stories.reduce((n, s) => n + s.clicks, 0);

  // Nothing to follow yet, and nothing followed before.
  const counting = !!profile?.linkUrl || posts > 0 || clicks > 0;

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
          <h1 className="type-display-page">Readers</h1>
        </header>

        {profile && <ReaderLinkForm link={toReaderLink(profile)} />}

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
          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-4">
            <Total label="Views" value={number(views)} />
            <Total label="Finished" value={rate(finished, views)} />
            <Total label="Shares" value={number(shares)} />
            <Total label="From shares" value={number(fromShares)} />
            <Total label="Clicks" value={counting ? number(clicks) : "–"} />
            <Total
              label="Click rate"
              value={counting ? rate(clicks, views) : "–"}
            />
          </dl>
          <p className="type-ui-small text-ink-muted">
            Finished means they reached the end. From shares are views from a
            link another reader passed on.{" "}
            {counting
              ? "Clicks are readers who went on to your writing."
              : "Add a link above to see how many readers follow it."}{" "}
            Your own visits aren&apos;t counted.
          </p>
        </section>

        {views > 0 && (
          <section className="flex flex-col gap-3">
            <h2 className="type-display-title">Where they came from</h2>
            <dl className="border-t border-border-strong">
              {sources.map(({ source, views: count }) => (
                <div
                  key={source ?? "unknown"}
                  className="flex border-b border-border py-3 type-ui-body text-ink"
                >
                  <dt className="flex-1">{sourceLabel(source)}</dt>
                  <dd className="tabular-nums">{number(count)}</dd>
                  <dd className="w-15 text-right text-ink-muted tabular-nums sm:w-20">
                    {rate(count, views)}
                  </dd>
                </div>
              ))}
            </dl>
            {sources.some((s) => s.source === null) && (
              <p className="type-ui-small text-ink-muted">
                Unknown is a link in a message or an app that doesn&apos;t say
                where its readers come from.
              </p>
            )}
          </section>
        )}

        {profile && stories.length > 0 ? (
          <table className="w-full table-fixed border-collapse text-left">
            <thead>
              <tr className="border-b border-border-strong type-label text-ink-muted">
                <th scope="col" className="py-2 font-normal">
                  Story
                </th>
                <th scope="col" className="w-13 py-2 text-right font-normal">
                  Views
                </th>
                <th
                  scope="col"
                  className="hidden w-24 py-2 text-right font-normal sm:table-cell"
                >
                  Finished
                </th>
                <th
                  scope="col"
                  className="w-15 py-2 text-right font-normal sm:w-20"
                >
                  Shares
                </th>
                <th
                  scope="col"
                  className="w-15 py-2 text-right font-normal sm:w-20"
                >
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
                    {story.views > 0 && (
                      <p className="mt-1 type-ui-small text-ink-muted">
                        <span className="sm:hidden">
                          {rate(story.finished, story.views)} finished
                          <br />
                        </span>
                        {story.sources.slice(0, 2).map((s, i) => (
                          // Phones have room for the first.
                          <span
                            key={s.source ?? "unknown"}
                            className={i ? "hidden sm:inline" : ""}
                          >
                            {i > 0 && " · "}
                            {sourceLabel(s.source)} {rate(s.views, story.views)}
                          </span>
                        ))}
                      </p>
                    )}
                  </th>
                  <td className="py-3 text-right align-top type-ui-body text-ink tabular-nums">
                    {number(story.views)}
                  </td>
                  <td className="hidden py-3 text-right align-top type-ui-body text-ink tabular-nums sm:table-cell">
                    {rate(story.finished, story.views)}
                  </td>
                  <td className="py-3 text-right align-top type-ui-body text-ink tabular-nums">
                    {number(story.shares)}
                  </td>
                  <td className="py-3 text-right align-top type-ui-body text-ink tabular-nums">
                    {number(story.clicks)}
                  </td>
                  <td className="hidden py-3 text-right align-top type-ui-body text-ink-muted tabular-nums sm:table-cell">
                    {rate(story.clicks, story.views)}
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
