import Link from "next/link";
import { AccountButton } from "@/components/stories/AccountButton";
import { StoriesSwitcher } from "@/components/stories/StoriesSwitcher";
import { StoryCard } from "@/components/stories/StoryCard";
import { NewStory } from "@/components/import/NewStory";
import { buttonClasses } from "@/components/ui/Button";
import { ColorBars } from "@/components/ui/ColorBars";
import { requireUser } from "@/lib/auth";
import { MAX_STORIES_PER_WRITER, STORIES_FULL_NOTE } from "@/lib/limits";
import { canPitch } from "@/lib/pitch";
import { prisma } from "@/lib/prisma";
import { listStoriesByOwner } from "@/lib/story/db";
import { storyPath } from "@/lib/story/link";

/** The tabs, once anything is live: `?show=`. */
const TABS = [
  { show: "all", label: "All" },
  { show: "live", label: "Live" },
  { show: "drafts", label: "Drafts" },
] as const;

/**
 * The writer's home (DESIGN-SYSTEM.md → Your stories): Your stories, a link
 * field to bring one in, and every story as its title page in miniature.
 * The first visit is just the bring-in, larger.
 */
export default async function StoriesPage({
  searchParams,
}: PageProps<"/stories">) {
  const user = await requireUser();
  const profile = await prisma.profile.findUnique({
    where: { id: user.id },
    select: { username: true, displayName: true, createdAt: true },
  });
  const growth = !!profile && canPitch(profile);
  const stories = await listStoriesByOwner(user.id, growth);
  const name = profile?.displayName?.trim() || profile?.username || "";
  const live = stories.filter((s) => s.status === "published").length;
  const drafts = stories.length - live;
  // All · Live · Drafts, once anything is live (links, so ?show= is shareable).
  const raw = (await searchParams).show;
  const show = live > 0 && (raw === "live" || raw === "drafts") ? raw : "all";
  const shown = stories.filter((s) =>
    show === "all"
      ? true
      : show === "live"
        ? s.status === "published"
        : s.status !== "published"
  );
  const counts = [
    live > 0 && `${live} LIVE`,
    `${drafts} ${drafts === 1 ? "DRAFT" : "DRAFTS"}`,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="flex min-h-dvh flex-col">
      <ColorBars />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 pt-8 pb-16 md:px-6">
        <header className="flex items-start gap-3">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            {growth ? (
              <StoriesSwitcher current="/stories" />
            ) : (
              <h1 className="type-display-page">Your stories</h1>
            )}
            {stories.length > 0 && (
              <p className="type-label text-ink-muted">{counts}</p>
            )}
          </div>
          {stories.length > 0 && (
            <Link
              href="/stories/readers"
              className={buttonClasses("secondary", "compact")}
            >
              Readers
            </Link>
          )}
          {profile && (
            <AccountButton
              name={name}
              username={profile.username}
              email={user.email ?? ""}
            />
          )}
        </header>

        {profile && stories.length === 0 ? (
          // The first visit: bringing a story in is the page.
          <section className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-6 pb-[10vh]">
            <div className="flex flex-col gap-2">
              <h2 className="type-display-cover">Bring your first story in</h2>
              <p className="type-ui-body text-ink-muted">
                Paste a link or start from scratch.
              </p>
            </div>
            <NewStory byline={name} first />
          </section>
        ) : (
          profile && (
            <>
              <section aria-label="Bring a story in">
                <NewStory byline={name} />
                {/* At the beta's story limit: said before any work is
                    done on a new one, not only when it's refused. */}
                {!growth && stories.length >= MAX_STORIES_PER_WRITER && (
                  <p
                    role="status"
                    className="mt-2 type-ui-small text-ink-muted"
                  >
                    {STORIES_FULL_NOTE}
                  </p>
                )}
              </section>
              {live > 0 && (
                <nav
                  aria-label="Show stories"
                  className="-mt-2 flex self-start rounded-sm bg-surface-alt p-[3px]"
                >
                  {TABS.map((tab) => (
                    <Link
                      key={tab.show}
                      href={
                        tab.show === "all"
                          ? "/stories"
                          : `/stories?show=${tab.show}`
                      }
                      aria-current={show === tab.show ? "page" : undefined}
                      className={`flex min-h-9 items-center gap-2 rounded-sm px-3 type-ui-small transition-colors focus-visible:outline-2 focus-visible:outline-accent ${show === tab.show ? "bg-control text-ink" : "text-ink-muted hover:text-ink"}`}
                    >
                      {tab.show === "live" && (
                        <span
                          aria-hidden
                          className="size-1.5 rounded-full bg-live"
                        />
                      )}
                      {tab.label}
                    </Link>
                  ))}
                </nav>
              )}
              {shown.length === 0 && (
                <p className="type-ui-body text-ink-muted">
                  {show === "live" ? "Nothing's live." : "No drafts."}
                </p>
              )}
              <ul className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {shown.map((story) => (
                  <StoryCard
                    key={story.id}
                    story={story}
                    readHref={storyPath(profile.username, story.slug)}
                    growth={growth}
                  />
                ))}
              </ul>
            </>
          )
        )}
      </main>
    </div>
  );
}
