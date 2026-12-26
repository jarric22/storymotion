import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { NewStory } from "@/components/import/NewStory";
import { AccountButton } from "@/components/stories/AccountButton";
import { GrowthActions } from "@/components/stories/GrowthActions";
import { PitchDay } from "@/components/stories/PitchDay";
import { StoriesSwitcher } from "@/components/stories/StoriesSwitcher";
import { buttonClasses } from "@/components/ui/Button";
import { ColorBars } from "@/components/ui/ColorBars";
import { requireUser } from "@/lib/auth";
import {
  type GrowthStory,
  listGrowthStories,
  type PitchStage,
} from "@/lib/growth";
import { canPitch } from "@/lib/pitch";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Growth stories · Antenna",
  robots: { index: false },
};

/** Where each story has got to: `?show=`, so each is a link. */
const TABS: { show: PitchStage | "all"; label: string; none: string }[] = [
  { show: "all", label: "All", none: "" },
  { show: "to-send", label: "To send", none: "Nothing's waiting to be sent." },
  { show: "sent", label: "Sent", none: "Nothing's waiting to be viewed." },
  { show: "viewed", label: "Viewed", none: "Nothing's waiting to be claimed." },
  { show: "claimed", label: "Claimed", none: "Nothing's been claimed yet." },
];

const Dash = () => (
  <span className="text-ink-faint">
    <span aria-hidden>–</span>
    <span className="sr-only">Not yet</span>
  </span>
);

/** When the writer viewed the story, or that they've only opened the link. */
function Viewed({ story }: { story: GrowthStory }) {
  if (story.readAt) return <PitchDay at={story.readAt} />;
  if (story.openedAt) {
    return <span className="text-ink-muted">Link opened</span>;
  }
  return <Dash />;
}

/** On phones, the latest thing that's happened, in a line. */
function Latest({ story }: { story: GrowthStory }) {
  if (story.claimedAt) {
    return (
      <>
        Claimed <PitchDay at={story.claimedAt} />
      </>
    );
  }
  if (story.readAt) {
    return (
      <>
        Viewed <PitchDay at={story.readAt} />
      </>
    );
  }
  if (story.sentOn) {
    return (
      <>
        Sent <PitchDay at={story.sentOn} />
        {story.openedAt && " · Link opened"}
      </>
    );
  }
  return story.openedAt ? "Link opened" : "Not sent yet";
}

/**
 * Growth stories (DESIGN-SYSTEM.md → Growth stories): the stories the growth
 * team makes for other writers, everyone's on one page: who each is for, who
 * made it, and when it was sent, viewed and claimed.
 */
export default async function GrowthPage({
  searchParams,
}: PageProps<"/stories/growth">) {
  const user = await requireUser();
  const profile = await prisma.profile.findUnique({
    where: { id: user.id },
    select: { username: true, displayName: true, createdAt: true },
  });
  if (!profile || !canPitch(profile)) notFound();
  const name = profile.displayName?.trim() || profile.username;
  const stories = await listGrowthStories(user.id);
  const raw = (await searchParams).show;
  const tab = TABS.find((t) => t.show === raw) ?? TABS[0];
  const shown = stories.filter(
    (s) => tab.show === "all" || s.stage === tab.show
  );
  const counts = [
    `${stories.filter((s) => s.sentOn).length} SENT`,
    `${stories.filter((s) => s.readAt).length} VIEWED`,
    `${stories.filter((s) => s.claimedAt).length} CLAIMED`,
  ].join(" · ");

  return (
    <div className="flex min-h-dvh flex-col">
      <ColorBars />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 pt-8 pb-16 md:px-6">
        <header className="flex items-start gap-3">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <StoriesSwitcher current="/stories/growth" />
            <p className="type-label text-ink-muted">{counts}</p>
          </div>
          <AccountButton
            name={name}
            username={profile.username}
            email={user.email ?? ""}
          />
        </header>

        <section
          aria-label="Bring a writer's piece in"
          className="flex flex-col gap-2"
        >
          <NewStory byline={name} growth />
          <p className="type-ui-small text-ink-muted">
            Start from a writer&apos;s post. A Substack post brings their name
            with it.
          </p>
        </section>

        {stories.length > 0 && (
          <nav
            aria-label="Show growth stories"
            className="-mt-2 flex max-w-full self-start overflow-x-auto rounded-sm bg-surface-alt p-[3px]"
          >
            {TABS.map((t) => (
              <Link
                key={t.show}
                href={
                  t.show === "all"
                    ? "/stories/growth"
                    : `/stories/growth?show=${t.show}`
                }
                aria-current={tab.show === t.show ? "page" : undefined}
                className={`flex min-h-9 items-center rounded-sm px-3 type-ui-small whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent ${tab.show === t.show ? "bg-control text-ink" : "text-ink-muted hover:text-ink"}`}
              >
                {t.label}
              </Link>
            ))}
          </nav>
        )}

        {shown.length === 0 ? (
          <p className="type-ui-body text-ink-muted">
            {stories.length === 0
              ? "Stories made for other writers show up here, for the whole team."
              : tab.none}
          </p>
        ) : (
          <table className="w-full table-fixed border-collapse text-left">
            <thead className="hidden md:table-header-group">
              <tr className="border-b border-border-strong type-label text-ink-muted">
                <th scope="col" className="py-2 font-normal">
                  Writer
                </th>
                <th scope="col" className="w-36 py-2 font-normal">
                  Made by
                </th>
                <th scope="col" className="w-28 py-2 font-normal">
                  Sent
                </th>
                <th scope="col" className="w-28 py-2 font-normal">
                  Viewed
                </th>
                <th scope="col" className="w-28 py-2 font-normal">
                  Claimed
                </th>
                <th scope="col" className="w-44 py-2">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="border-t border-border-strong md:border-t-0">
              {shown.map((story) => (
                <tr
                  key={story.id}
                  className="border-b border-border align-top type-ui-body text-ink"
                >
                  <th scope="row" className="py-3 pr-3 font-normal">
                    <span className="flex flex-col gap-1">
                      <span
                        className={`line-clamp-1 type-ui-heading ${story.needsWriter ? "text-attention" : ""}`}
                      >
                        {story.needsWriter
                          ? "Add the writer's name"
                          : story.writer}
                      </span>
                      <Title story={story} />
                      {story.post && (
                        <a
                          href={story.post.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="self-start truncate rounded-sm type-ui-small text-ink-muted underline underline-offset-4 hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
                        >
                          {story.post.label}
                        </a>
                      )}
                      {story.others > 0 && (
                        <span className="type-ui-small text-attention">
                          {story.others === 1
                            ? "Another story here is for this writer"
                            : `${story.others} other stories here are for this writer`}
                        </span>
                      )}
                      {story.linkOff && (
                        <span className="type-ui-small text-attention">
                          Published, so its link is off
                        </span>
                      )}
                      <span className="type-ui-small text-ink-muted md:hidden">
                        <Latest story={story} />
                        {story.maker && ` · by ${story.maker}`}
                      </span>
                    </span>
                  </th>
                  <td className="hidden truncate py-3 pr-3 md:table-cell">
                    {story.maker || <Dash />}
                  </td>
                  <td className="hidden py-3 md:table-cell">
                    {story.sentOn ? <PitchDay at={story.sentOn} /> : <Dash />}
                  </td>
                  <td className="hidden py-3 md:table-cell">
                    <Viewed story={story} />
                  </td>
                  <td className="hidden py-3 md:table-cell">
                    {story.claimedAt ? (
                      <PitchDay at={story.claimedAt} />
                    ) : (
                      <Dash />
                    )}
                  </td>
                  <td className="w-44 py-0.5">
                    <span className="flex items-center justify-end gap-1">
                      {story.stage !== "claimed" &&
                        story.ready &&
                        !story.linkOff && (
                          <Link
                            href={story.pitchHref}
                            className={`${buttonClasses("secondary", "tool")} shrink-0 whitespace-nowrap`}
                          >
                            View pitch
                          </Link>
                        )}
                      <GrowthActions story={story} />
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </main>
    </div>
  );
}

/** The story's title: to the editor for whoever made it, to the pitch page
 * for the rest of the team, to the writer's own story once that's Live. */
function Title({ story }: { story: GrowthStory }) {
  const href =
    story.liveHref ??
    (story.mine
      ? `/edit/${story.id}`
      : story.stage !== "claimed" && story.ready && !story.linkOff
        ? story.pitchHref
        : null);
  if (!href) return <span className="line-clamp-2">{story.title}</span>;
  return (
    <Link
      href={href}
      className="line-clamp-2 rounded-sm text-ink-soft underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-accent"
    >
      {story.title}
    </Link>
  );
}
